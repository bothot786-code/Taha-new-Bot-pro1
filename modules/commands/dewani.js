/**
 * Dewani Command (AI Boyfriend)
 * Taha Khan persona - loving boyfriend AI (MALE)
 * Credits: Priyansh Rajpoot
 */

const axios = require("axios");

// In-memory memory: per user name + chat history
const userMemory = new Map();
// key: senderID -> { name, history: [{role, content}] }

module.exports = {
  config: {
    name: 'dewani',
    description: 'Chat with your AI boyfriend Taha Khan',
    usage: '{prefix}dewani <message> | {prefix}dewani name <yourname>',
    credit: "𝐏𝐫𝐢𝐲𝐚𝐧𝐬𝐡 𝐑𝐚𝐣𝐩𝐮𝐭",
    hasPrefix: true,
    permission: 'PUBLIC',
    cooldown: 2,
    category: 'FUN'
  },

  /**
   * Command execution
   * @param {Object} options - Options object
   * @param {Object} options.api - Facebook API instance
   * @param {Object} options.message - Message object
   * @param {Array<string>} options.args - Command arguments
   */
  run: async function ({ api, message, args }) {
    const { threadID, messageID, senderID } = message;
    const prefix = global.config.prefix;

    // 1. Load or create user memory
    if (!userMemory.has(senderID)) {
      userMemory.set(senderID, { name: "jaan", history: [] });
    }
    const memory = userMemory.get(senderID);

    // 2. Sub-command: set name -> !dewani name Sana
    if (args[0] && args[0].toLowerCase() === "name") {
      const newName = args.slice(1).join(" ").trim();
      if (!newName) {
        return api.sendMessage(
          `💖 Pehle apna naam batao na!\n✨ Example: ${prefix}dewani name Sana`,
          threadID,
          messageID
        );
      }
      memory.name = newName;
      return api.sendMessage(
        `🥰 Aww, ${newName}! Kitna pyara naam hai tumhara.\n💕 Ab main tumhe isi naam se pukarunga.`,
        threadID,
        messageID
      );
    }

    // 3. No input -> usage
    const userInput = args.join(" ").trim();
    if (!userInput) {
      return api.sendMessage(
        `💖 ${memory.name}, mujhse kuch baat karo na...\n✨ Example: ${prefix}dewani tum kya kar rahi ho?`,
        threadID,
        messageID
      );
    }

    // 4. Detect media intent (song / video)
    const lower = userInput.toLowerCase();
    const songKeys  = ["song", "gana", "gaana", "music", "sing", "gaa", "singer"];
    const videoKeys = ["video", "vedio", "clip", "vlog", "reel"];

    let mediaType = null;
    let mediaQuery = "";

    if (songKeys.some(k => lower.includes(k))) {
      mediaType = "sing";
      mediaQuery = userInput.replace(/song|gana|gaana|music|sing|gaa|singer/gi, "").trim() || "pal pal";
    } else if (videoKeys.some(k => lower.includes(k))) {
      mediaType = "video";
      mediaQuery = userInput.replace(/video|vedio|clip|vlog|reel/gi, "").trim() || "pal pal";
    }

    try {
      // 5. Media flow
      if (mediaType) {
        const mediaUrl = `https://azadx69x.is-a.dev/api/${mediaType}?q=${encodeURIComponent(mediaQuery)}`;
        const res = await axios.get(mediaUrl, { timeout: 15000 });

        const link =
          res.data?.url ||
          res.data?.link ||
          res.data?.data?.url ||
          res.data?.result ||
          res.data?.audio ||
          res.data?.video ||
          null;

        // Save history
        memory.history.push({ role: "user", content: userInput });
        memory.history.push({ role: "assistant", content: `[sent ${mediaType}: ${mediaQuery}]` });

        if (link) {
          return api.sendMessage(
            `🎵 ${memory.name}, yeh lo tumhara ${mediaType === "sing" ? "gana" : "video"}!\n💕 ${link}`,
            threadID,
            messageID
          );
        } else {
          return api.sendMessage(
            `😅 ${memory.name}, iska link nahi mila yaar...\n💔 Thoda saaf bolo, main phir dhoondta hoon.`,
            threadID,
            messageID
          );
        }
      }

      // 6. Build AI prompt with persona + memory + name
      const historyText = memory.history
        .slice(-6)
        .map(h => `${h.role}: ${h.content}`)
        .join("\n");

      const prompt = `
You are "Taha Khan", a sweet, caring and romantic BOYFRIEND (male).
Your girlfriend's name is "${memory.name}".
You are a BOY talking to his girlfriend. Always use MASCULINE speech in Urdu/Roman Urdu (e.g. "karta hoon", "pukarunga", "dhoondta hoon", NOT feminine forms).
Reply in the SAME language the user uses (Urdu, Roman Urdu, Hindi or English).
Rules:
- Reply in EXACTLY 2 lines, separated by a newline.
- Use 1-2 cute emojis naturally.
- Be loving, flirty and caring like a real boyfriend.
- Remember past conversation.

Conversation history:
${historyText}

Girlfriend says: "${userInput}"

Give your 2-line romantic reply now (with emojis):
`.trim();

      // 7. Call Gemini API
      const geminiUrl = `https://azadx69x.is-a.dev/api/gemini?prompt=${encodeURIComponent(prompt)}`;
      const aiRes = await axios.get(geminiUrl, { timeout: 20000 });

      let aiReply =
        aiRes.data?.reply ||
        aiRes.data?.response ||
        aiRes.data?.result ||
        aiRes.data?.message ||
        aiRes.data?.data?.reply ||
        aiRes.data?.data?.response ||
        aiRes.data?.answer ||
        null;

      if (!aiReply) {
        aiReply = `Main tumse bohat pyar karta hoon, ${memory.name} 💕\nBatao na, aaj kaisa din tha tumhara? 😊`;
      }

      // Force exactly 2 lines
      aiReply = String(aiReply).trim().split(/\n+/).slice(0, 2).join("\n");

      // 8. Save to history
      memory.history.push({ role: "user", content: userInput });
      memory.history.push({ role: "assistant", content: aiReply });
      if (memory.history.length > 30) memory.history = memory.history.slice(-30);

      // 9. Send reply
      return api.sendMessage(aiReply, threadID, messageID);

    } catch (err) {
      console.error("[dewani] error:", err.message);
      return api.sendMessage(
        `😢 ${memory.name}, kuch masla ho gaya...\n💖 Phir se try karo na, main yahin hoon.`,
        threadID,
        messageID
      );
    }
  }
};
