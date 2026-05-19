import express from "express";
import { MongoClient, ObjectId } from "mongodb";
import CryptoJS from 'crypto-js';

const router = express.Router();
const uri = "mongodb://localhost:27017";
let client, db, connectionRequestsCollection, userCollection, chatsCollection;

const initializeDB = async () => {
  try {
    client = new MongoClient(uri, { useUnifiedTopology: true });
    await client.connect();
    db = client.db("myDatabase");
    connectionRequestsCollection = db.collection("connectionRequests");
    userCollection = db.collection("user");
    chatsCollection = db.collection("chats");
  } catch (err) {
    console.error("Failed to initialize MongoDB:", err);
    throw err;
  }
};

initializeDB().catch((err) => {
  console.error("Server startup failed due to DB error:", err);
  process.exit(1);
});

const getChatKey = (userEmail, agentEmail) => {
  const sortedEmails = [userEmail.toLowerCase(), agentEmail.toLowerCase()].sort().join('');
  return CryptoJS.SHA256(sortedEmails).toString();
};

const encryptMessage = (message, key) => {
  return CryptoJS.AES.encrypt(message, key).toString();
};

const decryptMessage = (encryptedMessage, key) => {
  const bytes = CryptoJS.AES.decrypt(encryptedMessage, key);
  return bytes.toString(CryptoJS.enc.Utf8);
};

router.post("/", async (req, res) => {
  try {
    const { userEmail, agentEmail, message } = req.body;

    if (!userEmail || !agentEmail) {
      return res.status(400).json({
        message: `Missing required fields: ${[
          !userEmail && "userEmail",
          !agentEmail && "agentEmail",
        ].filter(Boolean).join(", ")}`,
      });
    }

    const user = await userCollection.findOne({ email: userEmail });
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    const agent = await userCollection.findOne({ email: agentEmail, role: "agent" });
    if (!agent) {
      return res.status(404).json({ message: "Agent not found or not an agent" });
    }

    const connectionRequest = {
      userEmail,
      userId: user._id,
      agentEmail,
      agentId: agent._id,
      message: message?.trim() || "No message provided",
      status: "pending",
      createdAt: new Date(),
    };

    const result = await connectionRequestsCollection.insertOne(connectionRequest);
    res.status(201).json({ message: "Connection request created", requestId: result.insertedId });
  } catch (err) {
    console.error("Error creating connection request:", err);
    res.status(500).json({ message: "Server error" });
  }
});

router.get("/agent/:agentEmail", async (req, res) => {
  try {
    const { agentEmail } = req.params;
    const requests = await connectionRequestsCollection.find({ agentEmail }).toArray();
    res.json(requests);
  } catch (err) {
    console.error("Error fetching connection requests:", err);
    res.status(500).json({ message: "Server error" });
  }
});

router.delete("/:requestId", async (req, res) => {
  try {
    const { requestId } = req.params;
    const { agentEmail } = req.body;

    if (!agentEmail) {
      return res.status(400).json({ message: "Missing agentEmail" });
    }

    const request = await connectionRequestsCollection.findOne({
      _id: new ObjectId(requestId),
      agentEmail,
    });

    if (!request) {
      return res.status(404).json({ message: "Connection request not found or not authorized" });
    }

    await chatsCollection.deleteOne({ requestId: new ObjectId(requestId) });
    await connectionRequestsCollection.deleteOne({ _id: new ObjectId(requestId) });

    res.status(200).json({ message: "Connection request deleted successfully" });
  } catch (err) {
    console.error("Error deleting connection request:", err);
    res.status(500).json({ message: "Server error" });
  }
});

router.post("/chat", async (req, res) => {
  try {
    let { requestId, sender, message, isEncrypted } = req.body;

    if (!requestId || !sender || !message?.trim()) {
      return res.status(400).json({ message: "Missing required fields" });
    }

    let objectId;
    try {
      objectId = new ObjectId(requestId);
    } catch (e) {
      return res.status(400).json({ message: "Invalid requestId format" });
    }

    const request = await connectionRequestsCollection.findOne({ _id: objectId });
    if (!request) {
      return res.status(404).json({ message: "Connection request not found" });
    }

    const key = getChatKey(request.userEmail, request.agentEmail);
    let plainMessage = message;

    if (!isEncrypted) {
      message = encryptMessage(message.trim(), key);
      isEncrypted = true;
    } else {
      plainMessage = decryptMessage(message, key);
    }

    const chatMessage = {
      sender,
      message,
      createdAt: new Date(),
      isEncrypted,
    };

    await chatsCollection.updateOne(
      { requestId: objectId },
      {
        $push: { messages: chatMessage },
        $setOnInsert: { requestId: objectId, createdAt: new Date() }
      },
      { upsert: true }
    );

    const responseChatMessage = { ...chatMessage, message: plainMessage };
    res.status(201).json({ message: "Message sent", chatMessage: responseChatMessage });
  } catch (err) {
    console.error("Error sending chat:", err);
    res.status(500).json({ message: "Server error" });
  }
});

router.get("/chat/:requestId", async (req, res) => {
  try {
    const { requestId } = req.params;
    let objectId;
    try {
      objectId = new ObjectId(requestId);
    } catch (e) {
      return res.status(400).json({ message: "Invalid requestId format" });
    }

    const request = await connectionRequestsCollection.findOne({ _id: objectId });
    if (!request) {
      return res.status(404).json({ message: "Connection request not found" });
    }

    const key = getChatKey(request.userEmail, request.agentEmail);
    const chat = await chatsCollection.findOne({ requestId: objectId });

    if (!chat) {
      return res.json([]);
    }

    const decryptedMessages = (chat.messages || []).map((msg) => ({
      ...msg,
      message: msg.isEncrypted ? decryptMessage(msg.message, key) : msg.message,
    }));

    const sortedMessages = decryptedMessages.sort(
      (a, b) => new Date(a.createdAt) - new Date(b.createdAt)
    );

    res.json(sortedMessages);
  } catch (err) {
    console.error("Error fetching chats:", err);
    res.status(500).json({ message: "Server error" });
  }
});

process.on("SIGINT", async () => {
  if (client) {
    await client.close();
  }
  process.exit(0);
});

export default router;