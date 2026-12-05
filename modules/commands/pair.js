/**
 * Pair Command (Love Matchmaker)
 * Matches two random group members by gender
 * Credits: Priyansh Rajpoot
 */

const axios = require("axios");
const fs = require("fs");
const path = require("path");

// Fetch API base URL from GitHub raw
async function getApiBase() {
  try {
    const GITHUB_RAW = "https://raw.githubusercontent.com/Saim-x69x/sakura/main/ApiUrl.json";
    const res = await axios.get(GITHUB_RAW, { timeout: 10000 });
    return res.data.saimx69x || res.data.api || null;
  } catch (e) {
    console.error("GitHub raw fetch error:", e.message);
    return null;
  }
}

// Convert text to fancy font
async function toFont(text, id = 21) {
  try {
    const apiBase = await getApiBase();
    if (!apiBase) return text;
    const url = `${apiBase}/api/font?id=${id}&text=${encodeURIComponent(text)}`;
    const { data } = await axios.get(url, { timeout: 10000 });
    return data.output || text;
  } catch (e) {
    console.error("Font API error:", e.message);
    return text;
  }
}

module.exports = {
  config: {
    name: 'pair',
    aliases: ['lovepair', 'match'],
    description: 'Generate a love match between you and another group member',
    usage: '{prefix}pair',
    credit: "𝐏𝐫𝐢𝐲𝐚𝐧𝐬𝐡 𝐑𝐚𝐣𝐩𝐮𝐭",
    hasPrefix: true,
    permission: 'PUBLIC',
    cooldown: 10,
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

    try {
      // 1. Get sender name via Facebook API
      let senderName = "Unknown";
      try {
        const senderInfo = await api.getUserInfo([senderID]);
        if (senderInfo && senderInfo[senderID] && senderInfo[senderID].name) {
          senderName = senderInfo[senderID].name;
        }
      } catch (e) {
        console.error("[pair] getUserInfo error:", e.message);
      }

      // 2. Get thread info (members)
      const threadData = await api.getThreadInfo(threadID);
      const users = threadData.userInfo || [];

      // 3. Find sender gender
      const myData = users.find(u => u.id === senderID);
      if (!myData || !myData.gender) {
        return api.sendMessage(
          "⚠️ Tumhari gender detect nahi ho saki.\n❌ Dobara try karo baad mein.",
          threadID,
          messageID
        );
      }

      const myGender = myData.gender.toUpperCase();
      let matchCandidates = [];

      if (myGender === "MALE") {
        matchCandidates = users.filter(u => u.gender === "FEMALE" && u.id !== senderID);
      } else if (myGender === "FEMALE") {
        matchCandidates = users.filter(u => u.gender === "MALE" && u.id !== senderID);
      } else {
        return api.sendMessage(
          "⚠️ Tumhari gender undefined hai.\n❌ Match nahi mil sakta.",
          threadID,
          messageID
        );
      }

      if (matchCandidates.length === 0) {
        return api.sendMessage(
          "❌ Group mein koi suitable match nahi mila.\n💔 Baad mein try karo.",
          threadID,
          messageID
        );
      }

      // 4. Pick random match
      const selectedMatch = matchCandidates[Math.floor(Math.random() * matchCandidates.length)];
      let matchName = selectedMatch.name || "Unknown";

      // 5. Fancy names
      senderName = await toFont(senderName, 21);
      matchName = await toFont(matchName, 21);

      // 6. Avatars
      const avatar1 = `https://graph.facebook.com/${senderID}/picture?width=720&height=720&access_token=6628568379%7Cc1e620fa708a1d5696fb991c1bde5662`;
      const avatar2 = `https://graph.facebook.com/${selectedMatch.id}/picture?width=720&height=720&access_token=6628568379%7Cc1e620fa708a1d5696fb991c1bde5662`;

      // 7. API base
      const apiBase = await getApiBase();
      if (!apiBase) {
        return api.sendMessage(
          "❌ API base fetch nahi ho saka.\n💔 Baad mein try karo.",
          threadID,
          messageID
        );
      }

      // 8. Generate pair image
      const pairUrl = `${apiBase}/api/pair?avatar1=${encodeURIComponent(avatar1)}&avatar2=${encodeURIComponent(avatar2)}`;
      const outputPath = path.join(__dirname, `pair_${Date.now()}.png`);

      const imageRes = await axios.get(pairUrl, {
        responseType: "arraybuffer",
        timeout: 20000
      });
      fs.writeFileSync(outputPath, Buffer.from(imageRes.data, "binary"));

      // 9. Love percentage
      const lovePercent = Math.floor(Math.random() * 31) + 70;

      // 10. Message
      const finalMessage = `💞 𝗠𝗮𝘁𝗰𝗵𝗺𝗮𝗸𝗶𝗻𝗴 𝗖𝗼𝗺𝗽𝗹𝗲𝘁𝗲 💞

🎀 ${senderName} ✨️
🎀 ${matchName} ✨️

🕊️ 𝓓𝓮𝓼𝓽𝓲𝓷𝔂 𝓱𝓪𝓼 𝔀𝓻𝓲𝓽𝓽𝓮𝓷 𝔂𝓸𝓾𝓻 𝓷𝓪𝓶𝓮𝓼 𝓽𝓸𝓰𝓮𝓽𝓱𝓮𝓻 🌹
𝓜𝓪𝔂 𝔂𝓸𝓾𝓻 𝓫𝓸𝓷𝓭 𝓵𝓪𝓼𝓽 𝓯𝓸𝓻𝓮𝓿𝓮𝓻 ✨️

💘 𝙲𝚘𝚖𝚙𝚊𝚝𝚒𝚋𝚒𝚕𝚒𝚝𝚢: ${lovePercent}% 💘`;

      // 11. Send image + text
      api.sendMessage(
        { body: finalMessage, attachment: fs.createReadStream(outputPath) },
        threadID,
        () => {
          try { fs.unlinkSync(outputPath); } catch (e) {}
        },
        messageID
      );

    } catch (error) {
      console.error("[pair] error:", error.message);
      return api.sendMessage(
        "❌ Match banate waqt error aa gaya.\n💔 Dobara try karo.",
        threadID,
        messageID
      );
    }
  }
};
