import express from "express";
import { createServer as createViteServer } from "vite";
import path from "path";
import { fileURLToPath } from "url";
import axios from "axios";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json());

  // M-Pesa Mock API
  app.post("/api/mpesa/stkpush", async (req, res) => {
    const { phoneNumber, amount, orderId } = req.body;
    
    console.log(`Initiating STK Push for Order ${orderId}: ${amount} KES to ${phoneNumber}`);
    
    // In a real app, you would:
    // 1. Get Access Token from Safaricom
    // 2. Call the STK Push endpoint
    // 3. Handle the callback
    
    // Mocking a successful initiation
    setTimeout(() => {
      console.log(`Mock: STK Push for ${orderId} successful`);
    }, 2000);

    res.json({
      MerchantRequestID: "mock-merchant-id",
      CheckoutRequestID: "mock-checkout-id",
      ResponseCode: "0",
      ResponseDescription: "Success. Request accepted for processing",
      CustomerMessage: "Success. Request accepted for processing"
    });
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
