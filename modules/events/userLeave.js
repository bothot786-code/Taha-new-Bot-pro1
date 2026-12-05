/**
 * User Leave Event
 * Handles when users leave a group - with canvas-generated goodbye image
 * Credits: Priyansh Rajpoot
 */

const { createCanvas, loadImage } = require("canvas");
const fs = require("fs");
const path = require("path");

/* ──────────────────────────────────────────────
 * Canvas Goodbye Image Generator
 * ────────────────────────────────────────────── */
async function generateGoodbyeImage(avatarUrl, username, groupName, isAdminRemoval, adminName) {
  const W = 1024;
  const H = 560;
  const canvas = createCanvas(W, H);
  const ctx = canvas.getContext("2d");

  // ── 1. Gradient background (Red/Orange for goodbye) ──
  const grad = ctx.createLinearGradient(0, 0, W, H);
  grad.addColorStop(0, "#434343");
  grad.addColorStop(0.5, "#8e0e00");
  grad.addColorStop(1, "#1f1c2c");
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
  ctx.fillText(isAdminRemoval ? "REMOVED" : "GOODBYE", W / 2, 80);

  // ── 4. Avatar (circular, grayscale look) ──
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
    // grayscale filter for goodbye mood
    ctx.filter = "grayscale(60%)";
    ctx.drawImage(avatarImg, cx - avatarSize / 2, cy - avatarSize / 2, avatarSize, avatarSize);
    ctx.restore();
  } catch (e) {
    ctx.fillStyle = "#444";
    ctx.beginPath();
    ctx.arc(cx, cy, avatarSize / 2, 0, Math.PI * 2);
    ctx.fill();
  }

  // ── 5. Avatar border ──
  ctx.strokeStyle = "rgba(255,255,255,0.85)";
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.arc(cx, cy, avatarSize / 2, 0, Math.PI * 2);
  ctx.stroke();

  // ── 6. Username ──
  ctx.fillStyle = "#ffffff";
  ctx.font = "bold 38px sans-serif";
  ctx.fillText(truncate(ctx, username, 800), W / 2, 420);

  // ── 7. Subtitle ──
  ctx.fillStyle = "rgba(255,255,255,0.85)";
  ctx.font = "26px sans-serif";
  const subtitle = isAdminRemoval && adminName
    ? `was removed by ${adminName}`
    : `left ${groupName}`;
  ctx.fillText(truncate(ctx, subtitle, 800), W / 2, 465);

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

  // ── 10. Gold decorative dots ──
  ctx.fillStyle = "rgba(255,215,0,0.9)";
  ctx.beginPath();
  ctx.arc(W / 2 - 210, 523, 4, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(W / 2 + 210, 523, 4, 0, Math.PI * 2);
  ctx.fill();

  return canvas.toBuffer("image/png");
}

// Truncate long text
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
    name: 'userLeave',
    description: 'Handles when users leave a group',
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
    const { threadID, senderID } = message;

    try {
      const thread = await global.Thread.findOne({ threadID });

      if (thread && thread.settings && thread.settings.goodbye === false) {
        return global.logger.debug(`Goodbye message disabled for thread ${threadID}`);
      }

      const leftParticipantFbId = logMessageData.leftParticipantFbId;
      if (!leftParticipantFbId) return;

      // ── Bot removed ──
      if (leftParticipantFbId === global.client.botID) {
        global.logger.system(`Bot was removed from thread ${threadID}`);
        try {
          await global.controllers.thread.deleteThread(threadID);
          global.logger.database(`Thread ${threadID} deleted from database because bot was removed`);
        } catch (dbError) {
          global.logger.error(`Error deleting thread ${threadID} from database:`, dbError.message);
        }
        return;
      }

      // ── Get user name ──
      let userName = "Someone";
      if (thread && thread.users) {
        const user = thread.users.find(u => u.id === leftParticipantFbId);
        if (user) userName = user.name;
      }

      if (userName === "Someone") {
        try {
          const userInfo = await new Promise((resolve, reject) => {
            api.getUserInfo(leftParticipantFbId, (err, info) => {
              if (err) return reject(err);
              resolve(info[leftParticipantFbId]);
            });
          });
          if (userInfo && userInfo.name) userName = userInfo.name;
        } catch (error) {
          global.logger.error("Error getting user info:", error.message);
        }
      }

      // ── Check admin removal vs voluntary leave ──
      const adminId = message.author;
      const isAdminRemoval = adminId && adminId !== leftParticipantFbId;

      let adminName = null;
      if (isAdminRemoval) {
        try {
          const adminInfo = await new Promise((resolve, reject) => {
            api.getUserInfo(adminId, (err, info) => {
              if (err) return reject(err);
              resolve(info[adminId]);
            });
          });
          if (adminInfo && adminInfo.name) adminName = adminInfo.name;
        } catch (adminError) {
          global.logger.error("Error getting admin info:", adminError.message);
          adminName = "An admin";
        }
      }

      // ── Anti-out ──
      if (thread && thread.settings && thread.settings.antiOut === true && !isAdminRemoval) {
        try {
          await new Promise((resolve, reject) => {
            api.addUserToGroup(leftParticipantFbId, threadID, (err) => {
              if (err) return reject(err);
              resolve();
            });
          });

          await global.api.sendMessage(
            `⚠️ Anti-out is enabled in this group.\n` +
            `${userName} tried to leave but was added back.`,
            threadID
          );
          return;
        } catch (error) {
          global.logger.error("Error in anti-out processing:", error.message);
        }
      }

      // ── Get group name ──
      let threadName = "Group";
      try {
        const info = await api.getThreadInfo(threadID);
        threadName = info.threadName || "Group";
      } catch (e) {}

      // ── Build message + image ──
      let msgBody, avatarUrl, imageBuffer, imagePath, attachment = [];

      if (isAdminRemoval && adminName) {
        msgBody =
          `👮‍♂️ ${adminName} removed ${userName} from the group.\n` +
          `We hope to see you again someday.`;
      } else {
        msgBody =
          `👋 ${userName} has left the group.\n` +
          `We'll miss you!`;
      }

      try {
        avatarUrl = `https://graph.facebook.com/${leftParticipantFbId}/picture?height=720&width=720&access_token=6628568379%7Cc1e620fa708a1d5696fb991c1bde5662`;
        imageBuffer = await generateGoodbyeImage(
          avatarUrl,
          userName,
          threadName,
          isAdminRemoval,
          adminName
        );

        imagePath = path.join(__dirname, `goodbye_${leftParticipantFbId}_${Date.now()}.png`);
        fs.writeFileSync(imagePath, imageBuffer);
        attachment.push(fs.createReadStream(imagePath));

        setTimeout(() => {
          if (fs.existsSync(imagePath)) fs.unlinkSync(imagePath);
        }, 30000);
      } catch (imgErr) {
        global.logger.error("Error generating goodbye image:", imgErr);
      }

      // ── Send ──
      await global.api.sendMessage(
        { body: msgBody, attachment: attachment },
        threadID
      );

      // ── Update DB ──
      try {
        await global.controllers.thread.removeUserFromThread(threadID, leftParticipantFbId);
      } catch (dbError) {
        global.logger.error(`Error updating thread database for userLeave event:`, dbError.message);
      }

    } catch (error) {
      global.logger.error("Error in userLeave event:", error.message);
    }
  }
};
