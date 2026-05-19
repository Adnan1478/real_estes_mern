import express from "express";
import Razorpay from "razorpay";
import crypto from "crypto";

const router = express.Router();

router.post("/create-order", async (req, res) => {
  try {
    const razorpayInstance = new Razorpay({
      key_id: process.env.RAZORPAY_KEY_ID || "rzp_test_123",
      key_secret: process.env.RAZORPAY_KEY_SECRET || "rzp_test_secret",
    });

    const { amount, currency = "INR" } = req.body;
    
    if (!amount) {
      return res.status(400).json({ message: "Amount is required" });
    }

    // Razorpay Test Mode usually restricts transactions to ₹5,00,000
    // Real estate properties cost much more, so we cap the test amount here
    let safeAmount = amount;
    if (safeAmount > 500000) {
      safeAmount = 500000;
      console.log(`Capped amount from ${amount} to ${safeAmount} for Razorpay Test Mode limits.`);
    }

    const options = {
      amount: Math.round(safeAmount * 100), // amount in the smallest currency unit
      currency,
      receipt: `receipt_order_${Date.now()}`,
    };

    const order = await razorpayInstance.orders.create(options);
    
    if (!order) {
      return res.status(500).send("Some error occurred");
    }

    res.json(order);
  } catch (error) {
    console.error("Razorpay Create Order Error:", error);
    res.status(500).send(error);
  }
});

router.post("/verify", async (req, res) => {
  try {
    const {
      razorpay_order_id,
      razorpay_payment_id,
      razorpay_signature,
    } = req.body;

    const sign = razorpay_order_id + "|" + razorpay_payment_id;
    const expectedSign = crypto
      .createHmac("sha256", process.env.RAZORPAY_KEY_SECRET || "rzp_test_secret")
      .update(sign.toString())
      .digest("hex");

    if (razorpay_signature === expectedSign) {
      return res.status(200).json({ message: "Payment verified successfully" });
    } else {
      return res.status(400).json({ message: "Invalid signature sent!" });
    }
  } catch (error) {
    console.error("Razorpay Verification Error:", error);
    res.status(500).json({ message: "Internal Server Error!" });
  }
});

router.get("/key", (req, res) => {
  res.status(200).json({ key: process.env.RAZORPAY_KEY_ID || "rzp_test_123" });
});

export default router;
