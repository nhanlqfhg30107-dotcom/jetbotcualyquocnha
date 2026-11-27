export interface AutonomousStep {
  action: 'DRIVE_FORWARD' | 'DRIVE_REVERSE' | 'TURN_LEFT' | 'TURN_RIGHT' | 'TURBO_SPRINT' | 'SET_MOTORS' | 'STOP';
  speed: number;
  duration: number;
  rationale: string;
  leftSpeed?: number;
  rightSpeed?: number;
}

export interface SampleCodePreset {
  id: string;
  titleVi: string;
  titleEn: string;
  descVi: string;
  descEn: string;
  code: string;
}

export const SAMPLE_JETBOT_CODES: SampleCodePreset[] = [
  {
    id: 'square_loop',
    titleVi: '1. Chạy Hình Vuông (Vòng Lặp for)',
    titleEn: '1. Square Patrol (for loop)',
    descVi: 'Robot tự động chạy thẳng rồi rẽ trái 90° lặp lại 4 lần thành hình vuông.',
    descEn: 'Autonomous square path using a Python for-loop.',
    code: `# Code mẫu 1: Điều khiển JetBot chạy hình vuông (Python JetBot API)
from jetbot import Robot
import time

robot = Robot()

# Lặp 4 cạnh hình vuông
for i in range(4):
    robot.forward(0.7)
    time.sleep(1.8)
    robot.left(0.6)
    time.sleep(0.5)

robot.stop()`,
  },
  {
    id: 'zigzag_slalom',
    titleVi: '2. Lái Zig-Zag & Tăng Tốc Turbo',
    titleEn: '2. Zig-Zag & Turbo Sprint',
    descVi: 'Tiến thẳng, lạng trái, bứt tốc Turbo, lạng phải và lùi về vị trí an toàn.',
    descEn: 'Slalom forward, left, turbo sprint, right, and reverse.',
    code: `# Code mẫu 2: Lái Zig-Zag tự động & tăng tốc Turbo
from jetbot import Robot
import time

robot = Robot()

robot.forward(0.75)
time.sleep(1.5)

robot.left(0.65)
time.sleep(0.55)

robot.turbo(0.95)
time.sleep(1.4)

robot.right(0.65)
time.sleep(0.65)

robot.forward(0.7)
time.sleep(1.5)

robot.backward(0.5)
time.sleep(1.0)

robot.stop()`,
  },
  {
    id: 'differential_curve',
    titleVi: '3. Lái Đường Cong Vi Sai (set_motors)',
    titleEn: '3. Differential Arcs (set_motors)',
    descVi: 'Điều chỉnh tốc độ riêng từng bánh trái/phải để xe chạy uốn lượn hình chữ S.',
    descEn: 'Independent left/right wheel PWM speeds to trace smooth S-curves.',
    code: `# Code mẫu 3: Điều khiển vi sai 2 bánh độc lập (set_motors)
from jetbot import Robot
import time

robot = Robot()

# Bánh phải nhanh hơn -> Lượn cong sang trái
robot.set_motors(0.45, 0.95)
time.sleep(2.0)

# Bánh trái nhanh hơn -> Lượn cong sang phải
robot.set_motors(0.95, 0.45)
time.sleep(2.0)

# Chạy thẳng đều 2 bánh
robot.set_motors(0.8, 0.8)
time.sleep(1.5)

robot.stop()`,
  },
  {
    id: 'patrol_uturn',
    titleVi: '4. Tuần Tra Khứ Hồi & Quay Đầu 180°',
    titleEn: '4. Out-and-Back U-Turn Patrol',
    descVi: 'Tiến ra phía trước 2.5 giây, quay đầu 180° và tự động chạy quay về.',
    descEn: 'Drive out 2.5s, execute a 180-degree U-turn, and return to base.',
    code: `# Code mẫu 4: Tuần tra khứ hồi & quay đầu 180 độ
from jetbot import Robot
import time

robot = Robot()

# Đi ra tuyến tuần tra
robot.forward(0.75)
time.sleep(2.4)

# Quay đầu 180 độ sang phải
robot.right(0.65)
time.sleep(0.98)

# Quay trở về điểm xuất phát
robot.forward(0.75)
time.sleep(2.4)

robot.stop()`,
  },
];

export interface ParseCodeResult {
  steps: AutonomousStep[];
  errors: string[];
  totalDuration: number;
}

function clampSpeed(val: number, fallback: number): number {
  if (Number.isNaN(val)) return fallback;
  return Math.max(0.1, Math.min(1.5, val));
}

function clampDuration(val: number, fallback: number): number {
  if (Number.isNaN(val)) return fallback;
  return Math.max(0.1, Math.min(15.0, val));
}

export function parseJetBotCode(rawCode: string, language: 'vi' | 'en' = 'vi'): ParseCodeResult {
  const isVi = language === 'vi';
  const rawLines = rawCode.split(/\r?\n/);
  const errors: string[] = [];

  // Step 1: Unroll simple `for i in range(N):` loops
  const expandedLines: Array<{ lineNum: number; text: string }> = [];
  let i = 0;
  while (i < rawLines.length) {
    const raw = rawLines[i];
    const trimmed = raw.trim();

    if (!trimmed || trimmed.startsWith('#') || trimmed.startsWith('//')) {
      i++;
      continue;
    }

    const forMatch = trimmed.match(/^for\s+[a-zA-Z_]\w*\s+in\s+range\(\s*(\d+)\s*\)\s*:$/);
    if (forMatch) {
      const count = Math.min(24, Math.max(0, parseInt(forMatch[1], 10)));
      const baseIndent = raw.search(/\S/);
      const bodyLines: Array<{ lineNum: number; text: string }> = [];
      let j = i + 1;
      while (j < rawLines.length) {
        const nextRaw = rawLines[j];
        const nextTrimmed = nextRaw.trim();
        if (!nextTrimmed || nextTrimmed.startsWith('#') || nextTrimmed.startsWith('//')) {
          j++;
          continue;
        }
        const nextIndent = nextRaw.search(/\S/);
        if (nextIndent > baseIndent) {
          bodyLines.push({ lineNum: j + 1, text: nextTrimmed });
          j++;
        } else {
          break;
        }
      }
      if (bodyLines.length === 0) {
        errors.push(
          isVi
            ? `Dòng ${i + 1}: Vòng lặp 'for' chưa có lệnh thụt lề bên trong.`
            : `Line ${i + 1}: 'for' loop has no indented body statements.`
        );
      } else {
        for (let rep = 0; rep < count; rep++) {
          for (const bl of bodyLines) {
            expandedLines.push(bl);
          }
        }
      }
      i = j;
      continue;
    }

    expandedLines.push({ lineNum: i + 1, text: trimmed });
    i++;
  }

  // Step 2: Parse expanded statements into motion steps
  const steps: AutonomousStep[] = [];
  let pendingStep: AutonomousStep | null = null;

  const flushPending = () => {
    if (pendingStep) {
      steps.push(pendingStep);
      pendingStep = null;
    }
  };

  for (const { lineNum, text } of expandedLines) {
    // Strip inline comments
    const code = text.split('#')[0].split('//')[0].trim();
    if (!code) continue;

    // Ignore harmless Python setup lines
    if (
      /^import\s+/.test(code) ||
      /^from\s+\S+\s+import\s+/.test(code) ||
      /^[a-zA-Z_]\w*\s*=\s*Robot\(\s*\)$/.test(code) ||
      /^print\s*\(/.test(code)
    ) {
      continue;
    }

    // Match time.sleep(sec) or sleep(sec)
    const sleepMatch = code.match(/^(?:time\.)?sleep\(\s*([0-9.]+)\s*\)$/);
    if (sleepMatch) {
      const dur = clampDuration(parseFloat(sleepMatch[1]), 1.0);
      if (pendingStep) {
        pendingStep.duration = dur;
        steps.push(pendingStep);
        pendingStep = null;
      } else {
        steps.push({
          action: 'STOP',
          speed: 0,
          duration: dur,
          rationale: isVi ? `Đứng chờ ${dur}s` : `Wait ${dur}s`,
        });
      }
      continue;
    }

    // Match robot.set_motors(left, right) or set_motors(left, right)
    const setMotorsMatch = code.match(
      /^(?:robot\.)?set_motors\(\s*(-?[0-9.]+)\s*,\s*(-?[0-9.]+)\s*\)$/
    );
    if (setMotorsMatch) {
      flushPending();
      const leftSpeed = Math.max(-1.2, Math.min(1.2, parseFloat(setMotorsMatch[1])));
      const rightSpeed = Math.max(-1.2, Math.min(1.2, parseFloat(setMotorsMatch[2])));
      pendingStep = {
        action: 'SET_MOTORS',
        speed: Math.max(Math.abs(leftSpeed), Math.abs(rightSpeed)),
        leftSpeed,
        rightSpeed,
        duration: 1.5,
        rationale: isVi
          ? `set_motors(L=${leftSpeed}, R=${rightSpeed})`
          : `set_motors(L=${leftSpeed}, R=${rightSpeed})`,
      };
      continue;
    }

    // Match robot.forward/backward/left/right/turbo/stop(arg1?, arg2?)
    const methodMatch = code.match(
      /^(?:robot\.)?(forward|backward|left|right|turbo|stop)\(\s*([^)]*)\)$/
    );
    if (methodMatch) {
      flushPending();
      const fn = methodMatch[1];
      const args = methodMatch[2]
        .split(',')
        .map((a) => a.trim())
        .filter(Boolean)
        .map((a) => parseFloat(a));

      const spd = args[0] !== undefined ? clampSpeed(args[0], 0.7) : 0.7;
      const explicitDur = args[1] !== undefined ? clampDuration(args[1], 1.5) : null;

      let action: AutonomousStep['action'] = 'DRIVE_FORWARD';
      let rationale = '';
      if (fn === 'forward') {
        action = 'DRIVE_FORWARD';
        rationale = isVi ? `Tiến thẳng (tốc độ ${(spd * 100).toFixed(0)}%)` : `Forward (${(spd * 100).toFixed(0)}%)`;
      } else if (fn === 'backward') {
        action = 'DRIVE_REVERSE';
        rationale = isVi ? `Lùi lại (tốc độ ${(spd * 100).toFixed(0)}%)` : `Backward (${(spd * 100).toFixed(0)}%)`;
      } else if (fn === 'left') {
        action = 'TURN_LEFT';
        rationale = isVi ? `Rẽ trái (tốc độ ${(spd * 100).toFixed(0)}%)` : `Turn Left (${(spd * 100).toFixed(0)}%)`;
      } else if (fn === 'right') {
        action = 'TURN_RIGHT';
        rationale = isVi ? `Rẽ phải (tốc độ ${(spd * 100).toFixed(0)}%)` : `Turn Right (${(spd * 100).toFixed(0)}%)`;
      } else if (fn === 'turbo') {
        action = 'TURBO_SPRINT';
        rationale = isVi ? `Tăng tốc Turbo (${(spd * 100).toFixed(0)}%)` : `Turbo Sprint (${(spd * 100).toFixed(0)}%)`;
      } else if (fn === 'stop') {
        steps.push({
          action: 'STOP',
          speed: 0,
          duration: explicitDur ?? 0.35,
          rationale: isVi ? 'Dừng xe (robot.stop)' : 'Stop robot',
        });
        continue;
      }

      const stepObj: AutonomousStep = {
        action,
        speed: spd,
        duration: explicitDur ?? 1.5,
        rationale,
      };
      if (explicitDur !== null) {
        steps.push(stepObj);
      } else {
        pendingStep = stepObj;
      }
      continue;
    }

    // Match simple keyword syntax: FORWARD 2, TIEN 2, RE_TRAI 1, RE_PHAI 1, LUI 1.5, TURBO 2, STOP
    const simpleMatch = code.match(
      /^(FORWARD|BACKWARD|LEFT|RIGHT|TURBO|STOP|TIEN|LUI|TRAI|PHAI|RE_TRAI|RE_PHAI)(?:\s+([0-9.]+))?(?:\s+([0-9.]+))?$/i
    );
    if (simpleMatch) {
      flushPending();
      const kw = simpleMatch[1].toUpperCase();
      const dur = simpleMatch[2] ? clampDuration(parseFloat(simpleMatch[2]), 1.5) : 1.5;
      const spd = simpleMatch[3] ? clampSpeed(parseFloat(simpleMatch[3]), 0.7) : 0.7;

      const mapAction: Record<string, AutonomousStep['action']> = {
        FORWARD: 'DRIVE_FORWARD',
        TIEN: 'DRIVE_FORWARD',
        BACKWARD: 'DRIVE_REVERSE',
        LUI: 'DRIVE_REVERSE',
        LEFT: 'TURN_LEFT',
        TRAI: 'TURN_LEFT',
        RE_TRAI: 'TURN_LEFT',
        RIGHT: 'TURN_RIGHT',
        PHAI: 'TURN_RIGHT',
        RE_PHAI: 'TURN_RIGHT',
        TURBO: 'TURBO_SPRINT',
        STOP: 'STOP',
      };
      const action = mapAction[kw] || 'DRIVE_FORWARD';
      steps.push({
        action,
        speed: action === 'STOP' ? 0 : spd,
        duration: action === 'STOP' ? 0.35 : dur,
        rationale: `${kw} (${dur}s)`,
      });
      continue;
    }

    errors.push(
      isVi
        ? `Dòng ${lineNum}: Không nhận diện được lệnh "${code}".`
        : `Line ${lineNum}: Unrecognized command "${code}".`
    );
  }

  flushPending();

  const totalDuration = Number(steps.reduce((acc, s) => acc + s.duration, 0).toFixed(1));
  return { steps, errors, totalDuration };
}
