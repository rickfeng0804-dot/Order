import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI } from "@google/genai";
import dotenv from "dotenv";

dotenv.config();

async function startServer() {
  const app = express();
  const PORT = 3000;

  // Set higher request body size limit for base64 images
  app.use(express.json({ limit: "50mb" }));
  app.use(express.urlencoded({ limit: "50mb", extended: true }));

  // API Route: AI Menu Recognition
  app.post("/api/recognize-menu", async (req, res) => {
    try {
      const apiKey = process.env.GEMINI_API_KEY;
      if (!apiKey) {
        return res.status(400).json({
          error: "未在後台偵測到 GEMINI_API_KEY。請至系統 Secrets 面板中設定金鑰以啟用 AI 菜單辨識服務。"
        });
      }

      const { imageBase64 } = req.body;
      if (!imageBase64) {
        return res.status(400).json({ error: "未接收到圖片數據。" });
      }

      // Remove prefix (e.g. "data:image/jpeg;base64,") if exists
      const cleanBase64 = imageBase64.replace(/^data:image\/[a-zA-Z]+;base64,/, "");

      // Initialize GoogleGenAI SDK lazily
      const ai = new GoogleGenAI({ apiKey });

      const prompt = `你是一個專業的繁體中文菜單辨識與 OCR 助理。
請仔細分析這張菜單圖片，並將其轉換成點餐系統所需的結構化 JSON 格式。
請務必輸出一個符合以下格式的 JSON，不要包含任何額外的 Markdown 格式（如 \`\`\`json）或說明文字，只輸出一個純 JSON 字串即可。

JSON 格式要求如下：
{
  "categories": [
    {
      "id": "cat-1", // 請依序生成唯一的 id，如 cat-1, cat-2...
      "name": "分類名稱", // 例如：原茶系列、特調系列等
      "items": [
        {
          "id": "item-101", // 請生成唯一的 id，如 item-101, item-102...
          "name": "商品名稱", // 例如：古早の紅茶
          "prices": [
            { "label": "L", "price": 25 }, // 請找出對應的容量與價格，如果只有單一價格，請用 label: "標準"
            { "label": "XL", "price": 30 }
          ]
        }
      ]
    }
  ],
  "addons": [
    { "name": "配料名稱", "price": 10 } // 例如：珍珠、波霸、椰果。若無則不填
  ],
  "options": {
    "sweetness": ["無糖", "1分糖", "微糖", "半糖", "8分糖", "正常糖"],
    "ice": ["溫熱", "常溫", "去冰", "微冰", "少冰", "正常冰"]
  }
}

注意：
1. 請以繁體中文 (zh-TW) 輸出，確實分析圖片中所有的系列分類、商品名稱、尺寸對應價格（如大杯 L、特大杯 XL）。
2. 配料區（如加料區）請確實提取。
3. 確保輸出的 JSON 格式合法。只返回 JSON 物件本身，千萬不要包在 Markdown 的 \`\`\` 區塊中，也不要有額外說明字眼。`;

      const response = await ai.models.generateContent({
        model: "gemini-2.5-flash",
        contents: [
          {
            inlineData: {
              data: cleanBase64,
              mimeType: "image/jpeg"
            }
          },
          prompt
        ],
        config: {
          responseMimeType: "application/json"
        }
      });

      const responseText = response.text || "";
      let parsedData;
      try {
        parsedData = JSON.parse(responseText.trim());
      } catch (parseErr) {
        console.error("Failed to parse Gemini response as JSON:", responseText);
        // Try cleaning markdown format if any
        const cleanedText = responseText
          .replace(/```json/g, "")
          .replace(/```/g, "")
          .trim();
        parsedData = JSON.parse(cleanedText);
      }

      res.json({ success: true, menu: parsedData });
    } catch (error: any) {
      console.error("Error recognizing menu with Gemini:", error);
      res.status(500).json({ error: error.message || "AI 辨識過程中發生異常，請重試。" });
    }
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
