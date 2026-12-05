/**
 * Owner Command
 * Displays owner information with image
 * Credits: Priyansh Rajpoot
 */

const fs = require("fs-extra");
const axios = require("axios");
const path = require("path");

module.exports = {
  config: {
    name: 'owner',
    aliases: ['info', 'admin'],
    description: 'Shows owner information with image',
    usage: '{prefix}owner',
    credit: "𝐏𝐫𝐢𝐲𝐚𝐧𝐬𝐡 𝐑𝐚𝐣𝐩𝐮𝐭",
    hasPrefix: true,
    permission: 'PUBLIC',
    cooldown: 5,
    category: 'GENERAL'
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

    const ownerText =
`╭─ 👑 Oᴡɴᴇʀ Iɴғᴏ 👑 ─╮
│ 👤 Nᴀᴍᴇ       : 𝐓𝐀𝐇𝐀 𝐊𝐇𝐀𝐍
│ 🦋 Nɪᴄᴋ       : 𝐓𝐀𝐇𝐀 𝐊𝐇𝐀𝐍
│ 🎂 Aɢᴇ        : 18
│ 💘 Rᴇʟᴀᴛɪᴏɴ   : STFU
│ 🎓 Pʀᴏғᴇssɪᴏɴ : 𝐉𝐎𝐁
│ 📚 Eᴅᴜᴄᴀᴛɪᴏɴ  : 𝐆𝐎𝐕𝐄𝐓 𝐒𝐂𝐇𝐎𝐎𝐋
│ 🏡 LᴏᴄᴀᴛɪᴏN   : 𝐋𝐀𝐇𝐎𝐑𝐄, 𝐏𝐀𝐊𝐈𝐒𝐓𝐀𝐍
├─ 🔗 Cᴏɴᴛᴀᴄᴛ ─╮
│ 📘 Facebook  : id=100075933317520
│ 💬 Messenger : id=100075933317520
│ 📞 WhatsApp  : +923474771404
╰────────────────╯`;

    const cacheDir = path.join(__dirname, "cache");
    await fs.ensureDir(cacheDir);
    const imgPath = path.join(cacheDir, `owner_${Date.now()}.jpg`);
    const imgLink = "https://i.imgur.com/1tUVG85.jpeg";

    try {
      // Download image as buffer
      const res = await axios.get(imgLink, {
        responseType: "arraybuffer",
        timeout: 15000,
        headers: {
          "User-Agent": "Mozilla/5.0 (Windows NT 100.0; Win64; x64)"
        }
      });

      // Save to cache
      fs.writeFileSync(imgPath, Buffer.from(res.data, "binary"));

      // Send message with image
      return api.sendMessage(
        {
          body: ownerText,
          attachment: fs.createReadStream(imgPath)
        },
        threadID,
        () => {
          setTimeout(() => {
            if (fs.existsSync(imgPath)) {
              try { fs.unlinkSync(imgPath); } catch (e) {}
            }
          }, 3000);
        },
        messageID
      );

    } catch (error) {
      console.error("[owner] Image Error:", error.message || error);
      // Fallback: text only
      return api.sendMessage(ownerText, threadID, messageID);
    }
  }
};
