/**
 * User Join Event - Welcome new members with canvas-generated image
 * Credits: Priyansh Rajpoot
 */

const { createCanvas, loadImage } = require("canvas");
const fs = require("fs");
const path = require("path");

/* ──────────────────────────────────────────────
 * Canvas Welcome Image Generator
 * ────────────────────────────────────────────── */
async function generateWelcomeImage(avatarUrl, username, groupName) {
  const W = 1024;
  const H = 560;
  const canvas = createCanvas(W, H);
  const ctx = canvas.getContext("2d");

  // ── 1. Gradient background ──
  const grad = ctx.createLinearGradient(0, 0, W, H);
  grad.addColorStop(0, "#1e3c72");
  grad.addColorStop(0.5, "#2a5298");
  grad.addColorStop(1, "#6a3093");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, H);

  // ── 2. Decorative soft circles ──
  ctx.globalAlpha = 0.08;
  ctx.fillStyle = "#ffffff";
  ctx.beginPath();
  ctx.arc(120, 100, 180, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(950, 500, 220, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;

  // ── 3. Top title ──
  ctx.textAlign = "center";
  ctx.fillStyle = "#ffffff";
  ctx.font = "bold 46px sans-serif";
  ctx.fillText("WELCOME", W / 2, 80);

  // ── 4. Avatar (circular) ──
  const avatarSize = 200;
  const cx = W / 2;
  const cy = 130 + avatarSize / 2;

  try {
    const avatarImg = await loadImage(avatarUrl);
    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, avatarSize / 2, 0, Math.PI * 2);
    ctx.closePath();
    ctx.clip();
    ctx.drawImage(avatarImg, cx - avatarSize / 2, cy - avatarSize / 2, avatarSize, avatarSize);
    ctx.restore();
  } catch (e) {
    ctx.fillStyle = "#444";
    ctx.beginPath();
    ctx.arc(cx, cy, avatarSize / 2, 0, Math.PI * 2);
    ctx.fill();
  }

  // ── 5. Avatar border ──
  ctx.strokeStyle = "#ffffff";
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.arc(cx, cy, avatarSize / 2, 0, Math.PI * 2);
  ctx.stroke();

  // ── 6. Username ──
  ctx.fillStyle = "#ffffff";
  ctx.font = "bold 38px sans-serif";
  ctx.fillText(truncate(ctx, username, 800), W / 2, 420);

  // ── 7. Group name ──
  ctx.fillStyle = "rgba(255,255,255,0.85)";
  ctx.font = "26px sans-serif";
  ctx.fillText(truncate(ctx, `in ${groupName}`, 800), W / 2, 465);

  // ── 8. Divider line ──
  ctx.strokeStyle = "rgba(255,255,255,0.25)";
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(W / 2 - 180, 495);
  ctx.lineTo(W / 2 + 180, 495);
  ctx.stroke();

  // ── 9. Powered by Taha Khan ──
  ctx.fillStyle = "rgba(255,255,255,0.92)";
  ctx.font = "bold 22px sans-serif";
  ctx.fillText("Powered by Taha Khan", W / 2, 530);

  // Small decorative dots beside powered text
  ctx.fillStyle = "rgba(255,215,0,0.9)"; // gold
  ctx.beginPath();
  ctx.arc(W / 2 - 210, 523, 4, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(W / 2 + 210, 523, 4, 0, Math.PI * 2);
  ctx.fill();

  return canvas.toBuffer("image/png");
}

// Truncate long text so it fits
function truncate(ctx, text, maxWidth) {
  if (ctx.measureText(text).width <= maxWidth) return text;
  let t = text;
  while (t.length > 0 && ctx.measureText(t + "...").width > maxWidth) {
    t = t.slice(0, -1);
  }
  return t + "...";
}

/* ──────────────────────────────────────────────
 * Event Module
 * ────────────────────────────────────────────── */
module.exports = {
  config: {
    name: 'userJoin',
    description: 'Welcomes new users to a group',
    version: '1.0.0',
    credit: "𝐏𝐫𝐢𝐲𝐚𝐧𝐬𝐡 𝐑𝐚𝐣𝐩𝐮𝐭"
  },

  /**
   * Event execution
   * @param {Object} options - Options object
   * @param {Object} options.api - Facebook API instance
   * @param {Object} options.message - Message object
   * @param {Object} options.logMessageData - Event data
   */
  run: async function ({ api, message, logMessageData }) {
    const { threadID } = message;

    try {
      const thread = await global.Thread.findOne({ threadID });

      if (thread && thread.settings && thread.settings.welcome === false) {
        return global.logger.debug(`Welcome message disabled for thread ${threadID}`);
      }

      const addedParticipants = logMessageData.addedParticipants || [];
      if (addedParticipants.length === 0) return;

      const botAdded = addedParticipants.some(u => u.userFbId === global.client.botID);

      if (botAdded) {
        global.logger.system(`Bot was added to thread ${threadID}`);

        if (global.config.botNickname) {
          try {
            await new Promise((resolve, reject) => {
              api.changeNickname(global.config.botNickname, threadID, global.client.botID, (err) => {
                if (err) {
                  global.logger.error(`Error setting bot nickname in thread ${threadID}:`, err);
                  reject(err);
                } else {
                  global.logger.system(`✅ Bot nickname set to "${global.config.botNickname}" in thread ${threadID}`);
                  resolve();
                }
              });
            }).catch(() => {});
          } catch (nicknameError) {
            global.logger.error(`Error setting bot nickname:`, nicknameError);
          }
        }

        try {
          const threadInfo = await new Promise((resolve, reject) => {
            api.getThreadInfo(threadID, (err, info) => {
              if (err) return reject(err);
              resolve(info);
            });
          });

          const participants = [];
          const userInfoArray = Array.isArray(threadInfo.userInfo)
            ? threadInfo.userInfo
            : (threadInfo.participantIDs && Array.isArray(threadInfo.participantIDs))
              ? threadInfo.participantIDs.map(id => ({ id, name: "Facebook User" }))
              : [];

          for (const participant of userInfoArray) {
            if (!participant || !participant.id) continue;
            if (participant.id === global.client.botID) continue;

            let nickname = null;
            if (threadInfo.nicknames && threadInfo.nicknames[participant.id]) {
              nickname = threadInfo.nicknames[participant.id];
            }

            participants.push({
              id: participant.id,
              name: participant.name || "Facebook User",
              nickname: nickname,
              gender: participant.gender || null,
              vanity: participant.vanity && participant.vanity.trim() !== "" ? participant.vanity : null
            });

            await global.handleCreateDatabase?.createUser(participant.id, participant.name || "Facebook User");
          }

          await global.controllers.thread.createOrUpdateThread(
            threadInfo.threadID,
            { threadName: threadInfo.threadName || "Unnamed Group", users: participants }
          );

          global.logger.database(`Thread ${threadID} created/updated in database because bot was added`);
        } catch (dbError) {
          global.logger.error(`Error creating thread ${threadID} in database:`, dbError.message);
        }

        return global.api.sendMessage(
          `👋 Hello! I'm ${global.config.botNickname || "a Facebook Messenger Bot"}\n\n` +
          `Use ${global.config.prefix}help to see available commands.\n\n` +
          `Thank you for adding me to the group!`,
          threadID
        );
      }

      for (const participant of addedParticipants) {
        await global.handleCreateDatabase.createUser(participant.userFbId, participant.fullName);

        const currencyExists = await global.Currency.exists({ userID: participant.userFbId });
        if (!currencyExists) {
          await global.Currency.create({ userID: participant.userFbId });
          global.logger.database(`Created new currency record for user: ${participant.userFbId}`);
        }
      }

      let threadName = "Group";
      try {
        const info = await api.getThreadInfo(threadID);
        threadName = info.threadName || "Group";
      } catch (e) {}

      let welcomeMessage = "👋 Welcome to the group!";
      let attachment = [];

      if (addedParticipants.length === 1) {
        const user = addedParticipants[0];
        welcomeMessage =
          `👋 Welcome ${user.fullName} to ${threadName}!\n\n` +
          `We hope you enjoy your time here.\n` +
          `Use ${global.config.prefix}help to see available bot commands.`;

        try {
          const avatarUrl = `https://graph.facebook.com/${user.userFbId}/picture?height=720&width=720&access_token=6628568379%7Cc1e620fa708a1d5696fb991c1bde5662`;
          const imageBuffer = await generateWelcomeImage(avatarUrl, user.fullName, threadName);

          const imagePath = path.join(__dirname, `welcome_${user.userFbId}_${Date.now()}.png`);
          fs.writeFileSync(imagePath, imageBuffer);
          attachment.push(fs.createReadStream(imagePath));

          setTimeout(() => {
            if (fs.existsSync(imagePath)) fs.unlinkSync(imagePath);
          }, 30000);
        } catch (imgErr) {
          global.logger.error("Error generating welcome image:", imgErr);
        }
      } else {
        welcomeMessage =
          `👋 Welcome to ${threadName}!\n\n` +
          `${addedParticipants.map(u => `• ${u.fullName}`).join("\n")}\n\n` +
          `We hope you all enjoy your time here.\n` +
          `Use ${global.config.prefix}help to see available bot commands.`;
      }

      await global.api.sendMessage(
        { body: welcomeMessage, attachment: attachment },
        threadID
      );

      try {
        let threadInfo = null;
        try {
          threadInfo = await new Promise((resolve, reject) => {
            api.getThreadInfo(threadID, (err, info) => {
              if (err) return reject(err);
              resolve(info);
            });
          });
        } catch (threadInfoError) {
          global.logger.debug(`Could not get thread info for ${threadID}:`, threadInfoError.message);
        }

        for (const participant of addedParticipants) {
          if (participant.userFbId === global.client.botID) continue;

          let userInfo = null;
          if (threadInfo && threadInfo.userInfo && Array.isArray(threadInfo.userInfo)) {
            userInfo = threadInfo.userInfo.find(u => u.id === participant.userFbId);
          }

          const nickname = threadInfo?.nicknames?.[participant.userFbId] || null;

          await global.controllers.thread.addUserToThread(
            threadID,
            participant.userFbId,
            participant.fullName,
            nickname,
            userInfo?.gender || null,
            userInfo?.vanity && userInfo.vanity.trim() !== "" ? userInfo.vanity : null
          );
        }

        global.logger.database(`Updated thread ${threadID} with ${addedParticipants.length} new users using thread controller`);
      } catch (dbError) {
        global.logger.error(`Error updating thread database for userJoin event:`, dbError.message);
      }

    } catch (error) {
      global.logger.error("Error in userJoin event:", error.message);
    }
  }
};
