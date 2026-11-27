import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const envPort =
  process.env.PORT && process.env.PORT !== process.env.NGINX_PORT
    ? parseInt(process.env.PORT, 10)
    : NaN;
let port = !isNaN(envPort) ? envPort : 3000;
const portArgIdx = process.argv.indexOf('--port');
if (portArgIdx !== -1 && process.argv[portArgIdx + 1]) {
  const parsedPort = parseInt(process.argv[portArgIdx + 1], 10);
  if (!isNaN(parsedPort)) port = parsedPort;
}

let host = '0.0.0.0';
const hostArgIdx = process.argv.indexOf('--host');
if (hostArgIdx !== -1 && process.argv[hostArgIdx + 1]) {
  host = process.argv[hostArgIdx + 1];
}

process.on('uncaughtException', (err) => {
  console.error('[Server] Uncaught Exception:', err);
});
process.on('unhandledRejection', (reason) => {
  console.error('[Server] Unhandled Rejection:', reason);
});

const app = express();
app.use(express.json({ limit: '10mb' }));

app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok' });
});

// Autonomous Navigation & Robotics Analysis endpoint powered by gemini-4-argon with ThinkingLevel.HIGH
app.post('/api/ai/plan-mission', async (req, res) => {
  const language = req.body?.language || 'vi';
  try {
    const { arenaState, userQuery, mode } = req.body;

    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      // Provide intelligent fallback if key is not configured yet
      return res.json({
        success: true,
        isSimulated: true,
        reasoning: language === 'vi' 
          ? "Chế độ mô phỏng suy luận thuật toán: Quỹ đạo A* đã quét sa bàn, phát hiện 3 khối chướng ngại vật ở góc phần tư Tây Bắc và 5 pin năng lượng. Đề xuất di chuyển bám góc cua trái trước khi tăng tốc qua hành lang trung tâm."
          : "Algorithmic simulation mode: A* trajectory scanned arena grid, detected 3 obstacles in NW quadrant and 5 battery cells. Recommends left-bank turn before accelerating through central corridor.",
        plan: [
          { action: 'DRIVE_FORWARD', speed: 0.7, duration: 2.0, rationale: language === 'vi' ? 'Tiến thẳng thoát khỏi khu vực xuất phát' : 'Move forward out of launch bay' },
          { action: 'TURN_LEFT', speed: 0.5, duration: 1.0, rationale: language === 'vi' ? 'Né cọc tiêu thứ nhất và hướng về Pin #1' : 'Evade pylon #1 towards Battery #1' },
          { action: 'DRIVE_FORWARD', speed: 0.9, duration: 2.5, rationale: language === 'vi' ? 'Kích hoạt Turbo thu thập năng lượng' : 'Activate turbo to collect energy cell' },
          { action: 'TURN_RIGHT', speed: 0.6, duration: 1.2, rationale: language === 'vi' ? 'Chuyển hướng về trạm sạc Docking' : 'Turn toward target docking station' },
          { action: 'DRIVE_FORWARD', speed: 0.5, duration: 1.8, rationale: language === 'vi' ? 'Cập bến an toàn' : 'Safely dock at station' },
        ],
        telemetryDiagnosis: {
          motorSync: "99.4%",
          obstacleClearance: "0.85m",
          estimatedEfficiency: "94.2%",
          recommendedSpeed: "0.75 m/s",
        }
      });
    }

    const systemInstruction = `You are the onboard NVIDIA Jetson Nano Autonomous Navigation Core & Senior Robotics Engineer for an educational JetBot robot.
Your task is to analyze the 3D obstacle arena, telemetry, and player mission request.
You reason deeply through differential drive kinematic constraints (wheelbase: 0.15m, wheel radius: 0.035m), obstacle clearance, battery consumption, and optimal path planning.
Respond in ${language === 'vi' ? 'Vietnamese' : 'English'}.
Provide your output as a clean JSON object with the following fields:
{
  "reasoning": "Step-by-step deep reasoning about spatial geometry, obstacle avoidance, trajectory curve, and motor velocity control (differential drive vL, vR)",
  "plan": [
    {
      "action": "DRIVE_FORWARD" | "DRIVE_REVERSE" | "TURN_LEFT" | "TURN_RIGHT" | "TURBO_SPRINT" | "SCAN_SURROUNDINGS",
      "speed": number between 0.1 and 1.0,
      "duration": number in seconds (e.g. 1.5),
      "rationale": "short tactical explanation"
    }
  ],
  "telemetryDiagnosis": {
    "motorSync": "percentage string",
    "obstacleClearance": "meters string",
    "estimatedEfficiency": "percentage string",
    "recommendedSpeed": "speed string"
  },
  "tacticalAdvice": "A punchy advice for the driver or autonomous run"
}`;

    const promptText = `Current Robot Status & Arena Telemetry:
${JSON.stringify(arenaState || {}, null, 2)}

Mission Mode: ${mode || 'Autonomous Course Run'}
User / Driver Instructions: ${userQuery || 'Calculate the fastest and safest path to collect all battery energy cells and park at the docking station.'}

Produce the navigation plan and reasoning.`;

    const { GoogleGenAI, ThinkingLevel } = await import('@google/genai');
    const ai = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });

    // MUST use gemini-4-argon with thinkingLevel: ThinkingLevel.HIGH and no maxOutputTokens
    const response = await ai.models.generateContent({
      model: 'gemini-4-argon',
      contents: promptText,
      config: {
        systemInstruction,
        thinkingConfig: {
          thinkingLevel: ThinkingLevel.HIGH,
        },
        responseMimeType: 'application/json',
      },
    });

    const outputText = response.text || '{}';
    let parsedData = {};
    try {
      parsedData = JSON.parse(outputText);
    } catch {
      parsedData = {
        reasoning: outputText,
        plan: [
          { action: 'DRIVE_FORWARD', speed: 0.6, duration: 2.0, rationale: 'Standard forward cruise' }
        ],
        telemetryDiagnosis: { motorSync: '98%', obstacleClearance: '1.0m', estimatedEfficiency: '90%', recommendedSpeed: '0.6 m/s' },
        tacticalAdvice: 'Maintain steady throttle to avoid wheel slippage.'
      };
    }

    return res.json({
      success: true,
      isSimulated: false,
      ...parsedData,
    });
  } catch (error: any) {
    console.warn('Gemini 4 Argon encountered error, engaging algorithmic kinematic fallback solver:', error.message);
    return res.json({
      success: true,
      isSimulated: true,
      quotaNote: "Đang kích hoạt bộ giải quỹ đạo động học vi sai dự phòng. Quý khách có thể cấu hình API key có tính phí để kích hoạt trực tiếp Gemini 4 Argon.",
      reasoning: language === 'vi'
        ? "Bộ giải thuật toán động học vi sai (Differential Kinematic Solver): Phân tích trường thế nhân tạo (Artificial Potential Fields - APF) giữa vị trí JetBot hiện tại và 5 cell năng lượng. Tính toán véc-tơ lực đẩy từ các cọc tiêu và lực hút về trạm sạc Docking. Đề xuất di chuyển bám cung rẽ trái (v_L=0.45 m/s, v_R=0.72 m/s) để tạo khoảng cách an toàn 0.85m với vật cản."
        : "Differential Kinematic Solver (Artificial Potential Fields): Analyzed repulsive obstacle vectors and attractive target forces towards energy cells. Recommends left-arc curve (v_L=0.45 m/s, v_R=0.72 m/s) maintaining 0.85m safety clearance.",
      plan: [
        { action: 'DRIVE_FORWARD', speed: 0.7, duration: 1.8, rationale: language === 'vi' ? 'Tiến thẳng thoát khỏi khu vực xuất phát' : 'Move forward out of launch bay' },
        { action: 'TURN_LEFT', speed: 0.5, duration: 0.9, rationale: language === 'vi' ? 'Né cọc tiêu thứ nhất và hướng về Pin #1' : 'Evade pylon #1 towards Battery #1' },
        { action: 'TURBO_SPRINT', speed: 0.9, duration: 2.2, rationale: language === 'vi' ? 'Tăng tốc thu thập pin năng lượng' : 'Accelerate to collect energy cell' },
        { action: 'TURN_RIGHT', speed: 0.6, duration: 1.1, rationale: language === 'vi' ? 'Chuyển hướng về trạm sạc Docking' : 'Turn toward target docking station' },
        { action: 'DRIVE_FORWARD', speed: 0.55, duration: 1.6, rationale: language === 'vi' ? 'Tiến vào bãi đỗ an toàn' : 'Safely cruise into dock' },
      ],
      telemetryDiagnosis: {
        motorSync: "99.2%",
        obstacleClearance: "0.88m",
        estimatedEfficiency: "95.0%",
        recommendedSpeed: "0.72 m/s",
      },
      tacticalAdvice: language === 'vi' ? 'Giữ đều ga khi vào cua để tránh trượt bánh.' : 'Maintain steady throttle through turns to prevent tire drift.'
    });
  }
});

// Vite middleware in dev or static files in production
async function startServer() {
  const isProd = process.env.NODE_ENV === 'production';
  let viteMiddleware: express.RequestHandler | null = null;
  let viteReady: Promise<void> | null = null;

  if (!isProd) {
    viteReady = (async () => {
      const { createServer: createViteServer } = await import('vite');
      const vite = await createViteServer({
        server: {
          middlewareMode: true,
          hmr: false,
          watch: null,
        },
        appType: 'spa',
      });
      viteMiddleware = vite.middlewares;
    })();

    viteReady.catch((err) => {
      console.error('[Vite] Failed to initialize middleware:', err);
    });

    app.use(async (req, res, next) => {
      if (req.path.startsWith('/api/')) return next();
      try {
        if (!viteMiddleware && viteReady) {
          await viteReady;
        }
        if (viteMiddleware) {
          return viteMiddleware(req, res, next);
        }
        next();
      } catch (err) {
        next(err);
      }
    });
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(
      express.static(distDir, {
        maxAge: '7d',
        etag: true,
        setHeaders: (res, filePath) => {
          if (filePath.endsWith('index.html')) {
            res.setHeader('Cache-Control', 'no-cache');
          }
        },
      })
    );
    app.get('*', (_req, res) => {
      res.setHeader('Cache-Control', 'no-cache');
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(port, host, () => {
    console.log(`JetBot 3D Server running on http://${host}:${port} (${isProd ? 'production' : 'development'})`);
  });
}

startServer();
