import { useEffect, useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { invoke, isTauri } from '@tauri-apps/api/core'
import { listen } from '@tauri-apps/api/event'
import { getCurrentWindow } from '@tauri-apps/api/window'
import {
  busyAt,
  defaultSpeed,
  keysPerSecond,
  limits,
  loadFor,
  renderHz,
  smooth,
  sources,
  type Reading,
  type Speed,
} from './motion.ts'
import { width, height, displayWidth, frames, frameAt, paintFrame } from './film.ts'
import { characters, characterOrDefault, loadCharacter, sheetUrl, type Character } from './characters.ts'
import names from './characters.json'
import './style.css'

const native = isTauri()

function Cat({
  character,
  load,
  limit,
  mirrored,
}: {
  character: Character
  load: number
  limit: number
  mirrored: boolean
}) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const target = useRef({ load, limit })
  useEffect(() => {
    target.current = { load, limit }
  }, [load, limit])

  const phase = useRef(0)
  useEffect(() => {
    const ctx = canvas.current!.getContext('2d')!
    let cancelled = false
    let timer: number
    // Keep the previous frame visible until both modes of the new cat are ready.
    void loadCharacter(character)
      .then(([calm, busy]) => {
        if (cancelled) return
        let last = performance.now()
        let previous = -1
        function frame() {
          const now = performance.now()
          const { load, limit } = target.current
          const rate = keysPerSecond(load, limit)
          phase.current += (Math.min(now - last, 180) / 1000) * rate * Math.PI
          last = now
          const hot = load >= busyAt
          const index = frameAt(phase.current, hot)
          const key = hot ? index + frames : index
          if (key !== previous) {
            paintFrame(ctx, hot ? busy : calm, index)
            previous = key
          }
          timer = window.setTimeout(frame, 1000 / renderHz(rate))
        }
        frame()
      })
      .catch(console.error)
    return () => {
      cancelled = true
      clearTimeout(timer)
    }
  }, [character])
  return (
    <canvas
      className={mirrored ? 'mirrored' : undefined}
      width={width}
      height={height}
      ref={canvas}
      aria-label={names[character] + ' 타자 애니메이션'}
      onMouseDown={(e) => {
        if (native && e.button === 0 && !e.ctrlKey) void getCurrentWindow().startDragging()
      }}
      onContextMenu={(e) => {
        e.preventDefault()
        if (native) void invoke('pet_menu')
      }}
    />
  )
}

function DesktopPet() {
  const [character, setCharacter] = useState<Character | null>(null)
  useEffect(() => {
    const subscription = listen<string>('pet-character', (e) => setCharacter(characterOrDefault(e.payload)))
    void subscription
      .then(() => invoke<string>('current_character'))
      .then((id) => setCharacter((last) => last ?? characterOrDefault(id)))
      .catch((error) => {
        console.error(error)
        setCharacter((last) => last ?? 'A')
      })
    return () => {
      void subscription.then((stop) => stop())
    }
  }, [])
  const [data, setData] = useState<(Reading & { speed: Speed; load: number }) | null>(null)
  const [visible, setVisible] = useState(true)
  const [mirrored, setMirrored] = useState<boolean | null>(null)
  const [failed, setFailed] = useState(false)
  useEffect(() => {
    const unlisten = listen<boolean>('pet-visible', (e) => setVisible(e.payload))
    const orientation = listen<boolean>('pet-mirrored', (e) => setMirrored(e.payload))
    void orientation
      .then(() => invoke<boolean>('is_mirrored'))
      .then((initial) => setMirrored((current) => current ?? initial))
      .catch((error) => {
        console.error(error)
        setMirrored(false)
      })
    return () => {
      void unlisten.then((stop) => stop())
      void orientation.then((stop) => stop())
    }
  }, [])

  useEffect(() => {
    let stopped = false
    let timer: number
    async function poll() {
      try {
        const reading = await invoke<Reading & { speed: Speed }>('sample')
        if (stopped) return
        const next = loadFor(reading, reading.speed.source)
        setData((last) => ({
          ...reading,
          load: last && last.speed.source === reading.speed.source ? smooth(last.load, next) : next,
        }))
        setFailed(false)
      } catch (error) {
        console.error(error)
        if (!stopped) setFailed(true)
      }
      if (!stopped) timer = window.setTimeout(poll, 1000)
    }
    timer = window.setTimeout(poll, 500)
    return () => {
      stopped = true
      clearTimeout(timer)
    }
  }, [])

  return (
    <div className="pet">
      <output>
        {failed ? (
          '측정 재시도 중'
        ) : data ? (
          <>
            <span>CPU {Math.round(data.cpu)}%</span>
            <span>RAM {Math.round(data.memory)}%</span>
          </>
        ) : (
          '측정 중…'
        )}
      </output>
      {visible && character && mirrored !== null && (
        <Cat
          character={character}
          load={data?.load ?? 0}
          limit={data?.speed.limit ?? defaultSpeed.limit}
          mirrored={mirrored}
        />
      )}
    </div>
  )
}

function Preview() {
  const [character, setCharacter] = useState(() =>
    characterOrDefault(localStorage.getItem('wildpet.character')),
  )
  const [memory, setMemory] = useState(80)
  const [cpu, setCpu] = useState(20)
  const [speed, setSpeed] = useState(defaultSpeed)
  const load = loadFor({ cpu, memory }, speed.source)
  const [size, setSize] = useState(100)
  const [mirrored, setMirrored] = useState(false)
  return (
    <main>
      <section>
        <header>
          <strong>WildPet</strong>
          <span>모의 부하 테스트</span>
        </header>
        <div className="characters" role="group" aria-label="캐릭터 변경">
          {characters.map((id) => (
            <button
              key={id}
              aria-pressed={id === character}
              onClick={() => {
                setCharacter(id)
                localStorage.setItem('wildpet.character', id)
              }}
            >
              <span aria-hidden="true" style={{ backgroundImage: 'url(' + sheetUrl(id, 'calm') + ')' }} />
              {names[id]}
            </button>
          ))}
        </div>
        <div className="stage">
          <div className="preview-space">
            <div className="pet" style={{ width: (displayWidth * size) / 100 }}>
              <Cat character={character} load={load} limit={speed.limit} mirrored={mirrored} />
            </div>
          </div>
          <div className="stage-controls">
            <b>
              {load >= busyAt ? '열혈 모드 · ' : ''}초당 {keysPerSecond(load, speed.limit).toFixed(1)}타
            </b>
            <button aria-pressed={mirrored} onClick={() => setMirrored(!mirrored)}>
              ↔ 좌우 반전
            </button>
          </div>
        </div>
        <div className="speed-settings">
          <label>
            반응 기준
            <select
              value={speed.source}
              onChange={(e) => setSpeed({ ...speed, source: e.target.value as Speed['source'] })}
            >
              {Object.entries(sources).map(([key, label]) => (
                <option key={key} value={key}>
                  {label}
                </option>
              ))}
            </select>
          </label>
          <label>
            최고 속도
            <select
              value={speed.limit}
              onChange={(e) => setSpeed({ ...speed, limit: Number(e.target.value) })}
            >
              {limits.map((limit) => (
                <option key={limit} value={limit}>
                  초당 {limit}타
                </option>
              ))}
            </select>
          </label>
        </div>
        <label>
          펫 크기 <strong>{size}%</strong>
          <input
            type="range"
            min="50"
            max="200"
            step="25"
            value={size}
            onChange={(e) => setSize(Number(e.target.value))}
          />
        </label>
        <label>
          CPU 사용률 <strong>{cpu}%</strong>
          <input
            type="range"
            min="0"
            max="100"
            value={cpu}
            onChange={(e) => setCpu(Number(e.target.value))}
          />
        </label>
        <label>
          메모리 사용률 <strong>{memory}%</strong>
          <input
            type="range"
            min="0"
            max="100"
            value={memory}
            onChange={(e) => setMemory(Number(e.target.value))}
          />
        </label>
        <div className="presets">
          {[10, 50, 80, 100].map((value) => (
            <button
              key={value}
              aria-pressed={memory === value && cpu === value}
              onClick={() => {
                setMemory(value)
                setCpu(value)
              }}
            >
              {value}%
            </button>
          ))}
        </div>
      </section>
    </main>
  )
}
createRoot(document.getElementById('root')!).render(native ? <DesktopPet /> : <Preview />)
