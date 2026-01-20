'use client';

import { useEffect, useState } from 'react';

type SmokeEvent = {
  id: number;
  type: 'smoke' | 'urge';
  timestamp: string;
};

type Settings = {
  dailyLimit: number;
};

type SnakeCell = {
  x: number;
  y: number;
};

type Direction = 'up' | 'down' | 'left' | 'right';

const STORAGE_KEY_EVENTS = 'smoke-tracker-events-v1';
const STORAGE_KEY_SETTINGS = 'smoke-tracker-settings-v1';

// ======= МИНИ-ИГРА ЗМЕЙКА 8×8 (АВТОДВИЖЕНИЕ + БОНУС) =======

const BOARD_SIZE = 8;

function getRandomFreeCell(excluded: SnakeCell[]): SnakeCell {
  while (true) {
    const x = Math.floor(Math.random() * BOARD_SIZE);
    const y = Math.floor(Math.random() * BOARD_SIZE);
    const occupied = excluded.some((c) => c.x === x && c.y === y);
    if (!occupied) return { x, y };
  }
}

function SnakeMiniGame({
  onClose,
  onBonus,
}: {
  onClose: () => void;
  onBonus: () => void;
}) {
  const initialSnake: SnakeCell[] = [
    { x: 3, y: 4 },
    { x: 2, y: 4 },
  ];

  const [snake, setSnake] = useState<SnakeCell[]>(initialSnake);
  const [direction, setDirection] = useState<Direction>('right');
  const [food, setFood] = useState<SnakeCell>(() =>
    getRandomFreeCell(initialSnake)
  );
  const [status, setStatus] = useState<'running' | 'gameover'>(
    'running'
  );
  const [score, setScore] = useState(0);
  const [bonusGiven, setBonusGiven] = useState(false);

  const resetGame = () => {
    setSnake(initialSnake);
    setDirection('right');
    setFood(getRandomFreeCell(initialSnake));
    setScore(0);
    setStatus('running');
    setBonusGiven(false);
  };

  // Управление направлением с клавиатуры (только поворот)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (status !== 'running') return;

      if (e.key === 'ArrowUp' && direction !== 'down') {
        e.preventDefault();
        setDirection('up');
      } else if (e.key === 'ArrowDown' && direction !== 'up') {
        e.preventDefault();
        setDirection('down');
      } else if (e.key === 'ArrowLeft' && direction !== 'right') {
        e.preventDefault();
        setDirection('left');
      } else if (e.key === 'ArrowRight' && direction !== 'left') {
        e.preventDefault();
        setDirection('right');
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [direction, status]);

  // Автодвижение змейки + рост
  useEffect(() => {
    if (status !== 'running') return;

    const intervalId = window.setInterval(() => {
      setSnake((prevSnake) => {
        if (prevSnake.length === 0) return prevSnake;

        const head = prevSnake[0];
        let newHead: SnakeCell = { ...head };

        if (direction === 'up') newHead.y -= 1;
        if (direction === 'down') newHead.y += 1;
        if (direction === 'left') newHead.x -= 1;
        if (direction === 'right') newHead.x += 1;

        // Столкновение со стеной
        const hitWall =
          newHead.x < 0 ||
          newHead.x >= BOARD_SIZE ||
          newHead.y < 0 ||
          newHead.y >= BOARD_SIZE;

        // Столкновение с собой
        const hitSelf = prevSnake.some(
          (c) => c.x === newHead.x && c.y === newHead.y
        );

        if (hitWall || hitSelf) {
          setStatus('gameover');
          return prevSnake;
        }

        const ateFood =
          newHead.x === food.x && newHead.y === food.y;

        if (ateFood) {
          // выросли: новая голова + всё старое тело
          const newSnake = [newHead, ...prevSnake];
          setScore((s) => s + 1);
          setFood(getRandomFreeCell(newSnake));
          return newSnake;
        } else {
          // обычное движение: новая голова + тело без хвоста
          const newSnake = [newHead, ...prevSnake.slice(0, -1)];
          return newSnake;
        }
      });
    }, 200);

    return () => window.clearInterval(intervalId);
  }, [direction, status, food]);

  // Бонус: если счёт > 13 и бонус ещё не выдавался — сообщаем родителю
  useEffect(() => {
    if (!bonusGiven && score > 13) {
      onBonus();
      setBonusGiven(true);
    }
  }, [score, bonusGiven, onBonus]);

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        background: 'rgba(15,23,42,0.9)',
        display: 'flex',
        justifyContent: 'center',
        alignItems: 'center',
        zIndex: 999,
      }}
    >
      <div
        style={{
          width: 340,
          padding: 16,
          borderRadius: 16,
          background: '#020617',
          border: '1px solid rgba(148,163,184,0.5)',
          boxShadow: '0 20px 40px rgba(0,0,0,0.6)',
          display: 'flex',
          flexDirection: 'column',
          gap: 12,
        }}
      >
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            marginBottom: 4,
          }}
        >
          <div style={{ fontSize: 14, fontWeight: 600 }}>
            Мини-игра: Змейка 8×8
          </div>
          <button
            onClick={onClose}
            style={{
              border: 'none',
              background: 'transparent',
              color: '#9ca3af',
              cursor: 'pointer',
              fontSize: 16,
            }}
          >
            ✕
          </button>
        </div>

        <div
          style={{
            fontSize: 12,
            opacity: 0.8,
            marginBottom: 4,
          }}
        >
          Змейка двигается сама. Стрелками меняй направление, собирай
          красные квадраты и не врезайся.
        </div>
        <div
          style={{
            fontSize: 12,
            opacity: 0.9,
            marginBottom: 4,
            color: '#4ade80',
          }}
        >
          Правило: если наберёшь больше 13 очков, дневной лимит
          сигарет увеличится на 1.
        </div>

        <div
          style={{
            fontSize: 13,
            marginBottom: 4,
          }}
        >
          Счёт: <b>{score}</b> · Длина змейки: <b>{snake.length}</b>
        </div>

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: `repeat(${BOARD_SIZE}, 1fr)`,
            gap: 2,
            background: '#020617',
            padding: 4,
            borderRadius: 8,
            border: '1px solid rgba(148,163,184,0.5)',
          }}
        >
          {Array.from({ length: BOARD_SIZE }).map((_, y) =>
            Array.from({ length: BOARD_SIZE }).map((__, x) => {
              const isHead =
                snake[0]?.x === x && snake[0]?.y === y;
              const isBody = snake.some(
                (c, idx) =>
                  idx !== 0 && c.x === x && c.y === y
              );
              const isFood = food.x === x && food.y === y;

              let background = '#020617';
              if (isFood) background = '#ef4444';
              if (isBody) background = '#22c55e';
              if (isHead) background = '#16a34a';

              return (
                <div
                  key={`${x}-${y}`}
                  style={{
                    width: 24,
                    height: 24,
                    borderRadius: 4,
                    background,
                    boxSizing: 'border-box',
                  }}
                />
              );
            })
          )}
        </div>

        {status === 'gameover' && (
          <div
            style={{
              fontSize: 13,
              color: '#f97373',
              marginTop: 4,
            }}
          >
            Игра окончена. Ты врезался. Попробуй ещё раз 💪
          </div>
        )}

        <div
          style={{
            display: 'flex',
            gap: 8,
            marginTop: 8,
          }}
        >
          <button
            onClick={resetGame}
            style={{
              flex: 1,
              padding: '8px 12px',
              borderRadius: 999,
              border: 'none',
              cursor: 'pointer',
              fontSize: 13,
              fontWeight: 500,
              background: '#22c55e',
              color: 'white',
            }}
          >
            Сыграть ещё
          </button>
          <button
            onClick={onClose}
            style={{
              flex: 1,
              padding: '8px 12px',
              borderRadius: 999,
              border: '1px solid rgba(148,163,184,0.7)',
              cursor: 'pointer',
              fontSize: 13,
              fontWeight: 500,
              background: 'transparent',
              color: '#e5e7eb',
            }}
          >
            Закрыть
          </button>
        </div>
      </div>
    </div>
  );
}

// ======= ОСНОВНОЕ ПРИЛОЖЕНИЕ =======

export default function Home() {
  const [events, setEvents] = useState<SmokeEvent[]>([]);
  const [dailyLimit, setDailyLimit] = useState<number>(10);
  const [showGame, setShowGame] = useState(false);

  // Чтение данных при загрузке
  useEffect(() => {
    if (typeof window === 'undefined') return;

    const savedEvents = window.localStorage.getItem(STORAGE_KEY_EVENTS);
    if (savedEvents) {
      try {
        setEvents(JSON.parse(savedEvents));
      } catch (e) {
        console.error('Failed to parse saved events', e);
      }
    }

    const savedSettings = window.localStorage.getItem(STORAGE_KEY_SETTINGS);
    if (savedSettings) {
      try {
        const parsed: Settings = JSON.parse(savedSettings);
        if (
          parsed &&
          typeof parsed.dailyLimit === 'number' &&
          !Number.isNaN(parsed.dailyLimit)
        ) {
          setDailyLimit(parsed.dailyLimit);
        }
      } catch (e) {
        console.error('Failed to parse settings', e);
      }
    }
  }, []);

  // Сохранение событий
  useEffect(() => {
    if (typeof window === 'undefined') return;
    window.localStorage.setItem(
      STORAGE_KEY_EVENTS,
      JSON.stringify(events)
    );
  }, [events]);

  // Сохранение настроек
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const settings: Settings = { dailyLimit };
    window.localStorage.setItem(
      STORAGE_KEY_SETTINGS,
      JSON.stringify(settings)
    );
  }, [dailyLimit]);

  const addEvent = (type: 'smoke' | 'urge') => {
    const now = new Date();
    const newEvent: SmokeEvent = {
      id: Date.now(),
      type,
      timestamp: now.toISOString(),
    };
    setEvents((prev) => [newEvent, ...prev]);
  };

  const clearAll = () => {
    if (!confirm('Точно удалить все данные?')) return;
    setEvents([]);
  };

  const today = new Date();
  const todayStr = today.toISOString().slice(0, 10);

  const todayEvents = events.filter(
    (e) => e.timestamp.slice(0, 10) === todayStr
  );
  const todaySmoked = todayEvents.filter((e) => e.type === 'smoke')
    .length;
  const todayUrges = todayEvents.filter((e) => e.type === 'urge')
    .length;

  const isOverLimit =
    dailyLimit > 0 && todaySmoked > dailyLimit;
  const progressPercent =
    dailyLimit > 0
      ? Math.min(100, Math.round((todaySmoked / dailyLimit) * 100))
      : 0;

  const handleLimitChange = (value: string) => {
    const num = Number(value.replace(',', '.'));
    if (Number.isNaN(num) || num < 0) {
      setDailyLimit(0);
    } else {
      setDailyLimit(num);
    }
  };

  const getSmokedForDate = (dateKey: string) => {
    return events.filter(
      (e) =>
        e.type === 'smoke' &&
        e.timestamp.slice(0, 10) === dateKey
    ).length;
  };

  const last7Days = (() => {
    const result: {
      dateKey: string;
      label: string;
      smoked: number;
      overLimit: boolean;
    }[] = [];

    for (let i = 6; i >= 0; i--) {
      const d = new Date();
      d.setDate(today.getDate() - i);
      const dateKey = d.toISOString().slice(0, 10);
      const smoked = getSmokedForDate(dateKey);
      const overLimit =
        dailyLimit > 0 && smoked > dailyLimit;
      const label = d.toLocaleDateString(undefined, {
        weekday: 'short',
        day: '2-digit',
        month: '2-digit',
      });

      result.push({ dateKey, label, smoked, overLimit });
    }

    return result;
  })();

  let streakDays = 0;
  if (dailyLimit > 0) {
    for (let i = 0; i < 30; i++) {
      const d = new Date();
      d.setDate(today.getDate() - i);
      const dateKey = d.toISOString().slice(0, 10);
      const smoked = getSmokedForDate(dateKey);

      if (smoked <= dailyLimit) {
        streakDays++;
      } else {
        break;
      }
    }
  }

  const handleGameBonus = () => {
    setDailyLimit((prev) => prev + 1);
  };

  return (
    <main
      style={{
        minHeight: '100vh',
        display: 'flex',
        justifyContent: 'center',
        padding: '40px 16px',
        background: '#0f172a',
        color: '#e5e7eb',
        boxSizing: 'border-box',
      }}
    >
      <div
        style={{
          width: '100%',
          maxWidth: 480,
          borderRadius: 16,
          padding: 24,
          background: '#020617',
          boxShadow: '0 20px 40px rgba(0,0,0,0.4)',
          position: 'relative',
        }}
      >
        <h1 style={{ fontSize: 24, marginBottom: 4 }}>Smoke Tracker</h1>
        <p style={{ fontSize: 14, opacity: 0.8, marginBottom: 24 }}>
          Отмечай каждый раз, когда ты <b>куришь</b> или когда было{' '}
          <b>желание, но ты удержался</b>. За крутой результат в змейке
          можно получить +1 к лимиту.
        </p>

        {/* Цель / лимит */}
        <section
          style={{
            marginBottom: 24,
            padding: 16,
            borderRadius: 12,
            background: '#020617',
            border: '1px solid rgba(148,163,184,0.4)',
          }}
        >
          <div
            style={{
              fontSize: 13,
              opacity: 0.8,
              marginBottom: 8,
            }}
          >
            Цель на день
          </div>

          <div
            style={{
              display: 'flex',
              gap: 8,
              alignItems: 'center',
              marginBottom: 8,
            }}
          >
            <label
              style={{
                fontSize: 13,
                opacity: 0.8,
                minWidth: 120,
              }}
            >
              Лимит сигарет:
            </label>
            <input
              type="number"
              min={0}
              value={dailyLimit}
              onChange={(e) =>
                handleLimitChange(e.target.value)
              }
              style={{
                width: 80,
                padding: '6px 8px',
                borderRadius: 8,
                border: '1px solid rgba(148,163,184,0.6)',
                background: '#020617',
                color: '#e5e7eb',
                fontSize: 13,
              }}
            />
          </div>

          <div
            style={{
              fontSize: 13,
              marginBottom: 6,
            }}
          >
            Сегодня: {todaySmoked} /{' '}
            {dailyLimit > 0 ? dailyLimit : '—'} сигарет
          </div>

          {dailyLimit > 0 && (
            <div
              style={{
                width: '100%',
                height: 8,
                borderRadius: 999,
                background: '#020617',
                border: '1px solid rgba(148,163,184,0.5)',
                overflow: 'hidden',
                marginBottom: 6,
              }}
            >
              <div
                style={{
                  width: `${progressPercent}%`,
                  height: '100%',
                  background: isOverLimit ? '#ef4444' : '#22c55e',
                  transition: 'width 0.2s ease',
                }}
              />
            </div>
          )}

          <div
            style={{
              fontSize: 12,
              opacity: isOverLimit ? 1 : 0.7,
              color: isOverLimit ? '#f97373' : '#9ca3af',
            }}
          >
            {dailyLimit === 0 && 'Лимит не задан.'}
            {dailyLimit > 0 && !isOverLimit && (
              <>Ты в пределах лимита, так держать 💪</>
            )}
            {dailyLimit > 0 && isOverLimit && (
              <>Лимит превышен. Обрати внимание на этот день.</>
            )}
          </div>
        </section>

        {/* Сегодня */}
        <section style={{ marginBottom: 24 }}>
          <div style={{ fontSize: 12, opacity: 0.7, marginBottom: 8 }}>
            Сегодня
          </div>
          <div style={{ display: 'flex', gap: 12 }}>
            <div
              style={{
                flex: 1,
                padding: 16,
                borderRadius: 12,
                background: '#111827',
              }}
            >
              <div
                style={{ fontSize: 12, opacity: 0.7, marginBottom: 4 }}
              >
                Сигареты
              </div>
              <div style={{ fontSize: 24, fontWeight: 600 }}>
                {todaySmoked}
              </div>
            </div>
            <div
              style={{
                flex: 1,
                padding: 16,
                borderRadius: 12,
                background: '#111827',
              }}
            >
              <div
                style={{ fontSize: 12, opacity: 0.7, marginBottom: 4 }}
              >
                Удержался
              </div>
              <div style={{ fontSize: 24, fontWeight: 600 }}>
                {todayUrges}
              </div>
            </div>
          </div>
        </section>

        {/* Статистика */}
        <section
          style={{
            marginBottom: 24,
            padding: 16,
            borderRadius: 12,
            background: '#020617',
            border: '1px solid rgba(148,163,184,0.4)',
          }}
        >
          <div
            style={{
              fontSize: 12,
              opacity: 0.7,
              marginBottom: 8,
            }}
          >
            Статистика
          </div>

          <div
            style={{
              fontSize: 13,
              marginBottom: 10,
            }}
          >
            Стрик дней без превышения лимита:{' '}
            <b>{dailyLimit > 0 ? streakDays : '—'}</b>
          </div>

          <div
            style={{
              fontSize: 12,
              opacity: 0.7,
              marginBottom: 4,
            }}
          >
            Последние 7 дней
          </div>

          <ul
            style={{
              listStyle: 'none',
              padding: 0,
              margin: 0,
              fontSize: 13,
            }}
          >
            {last7Days.map((day) => (
              <li
                key={day.dateKey}
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  padding: '4px 0',
                  opacity: day.dateKey === todayStr ? 1 : 0.85,
                }}
              >
                <span>{day.label}</span>
                <span>
                  {day.smoked} сиг.
                  {dailyLimit > 0 && (
                    <span
                      style={{
                        marginLeft: 8,
                        color: day.overLimit
                          ? '#f97373'
                          : '#4ade80',
                      }}
                    >
                      {day.overLimit ? '⚠️' : '✅'}
                    </span>
                  )}
                </span>
              </li>
            ))}
          </ul>
        </section>

        {/* Кнопки действий */}
        <section
          style={{ display: 'flex', gap: 12, marginBottom: 24 }}
        >
          <button
            onClick={() => addEvent('smoke')}
            style={{
              flex: 1,
              padding: '12px 16px',
              borderRadius: 999,
              border: 'none',
              cursor: 'pointer',
              fontSize: 16,
              fontWeight: 500,
              background: '#ef4444',
              color: 'white',
            }}
          >
            🚬 Курил
          </button>
          <button
            onClick={() => {
              addEvent('urge');
              setShowGame(true);
            }}
            style={{
              flex: 1,
              padding: '12px 16px',
              borderRadius: 999,
              border: 'none',
              cursor: 'pointer',
              fontSize: 16,
              fontWeight: 500,
              background: '#22c55e',
              color: 'white',
            }}
          >
            💪 Удержался
          </button>
        </section>

        {/* История */}
        <section
          style={{
            marginBottom: 16,
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
          }}
        >
          <div style={{ fontSize: 14, opacity: 0.8 }}>История</div>
          {events.length > 0 && (
            <button
              onClick={clearAll}
              style={{
                fontSize: 12,
                border: 'none',
                background: 'transparent',
                color: '#9ca3af',
                cursor: 'pointer',
                textDecoration: 'underline',
              }}
            >
              Очистить всё
            </button>
          )}
        </section>

        {events.length === 0 ? (
          <p style={{ fontSize: 13, opacity: 0.7 }}>
            Пока нет записей. Нажми на одну из кнопок выше.
          </p>
        ) : (
          <ul
            style={{
              listStyle: 'none',
              padding: 0,
              margin: 0,
              maxHeight: 320,
              overflowY: 'auto',
            }}
          >
            {events.map((event) => {
              const date = new Date(event.timestamp);
              const timeStr = date.toLocaleTimeString(undefined, {
                hour: '2-digit',
                minute: '2-digit',
              });
              const dateStr = date.toLocaleDateString();
              const isSmoke = event.type === 'smoke';

              return (
                <li
                  key={event.id}
                  style={{
                    padding: '8px 0',
                    borderBottom:
                      '1px solid rgba(148,163,184,0.2)',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    fontSize: 14,
                  }}
                >
                  <div>
                    <div style={{ fontWeight: 500 }}>
                      {isSmoke ? '🚬 Курил' : '💪 Удержался'}
                    </div>
                    <div
                      style={{
                        fontSize: 12,
                        opacity: 0.7,
                      }}
                    >
                      {dateStr} • {timeStr}
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        )}

        {showGame && (
          <SnakeMiniGame
            onClose={() => setShowGame(false)}
            onBonus={handleGameBonus}
          />
        )}
      </div>
    </main>
  );
}
