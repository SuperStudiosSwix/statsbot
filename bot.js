const { Telegraf } = require('telegraf');
const fs = require("fs");
const path = require("path")
const bot = new Telegraf('8843730784:AAHzBpBplL2UPmrqT9nIxnziusj7YQ1QQo8');
function addWordsToUser(userId, wordCount) {
    let users = [];
    try {
        const fd = fs.readFileSync("users.json", "utf8");
        users = JSON.parse(fd || "[]");
    } catch (e) {
        users = [];
    }

    const user = users.find(u => u.id === userId);
    if (user) {
        user.words = (user.words || 0) + wordCount;
        fs.writeFileSync("users.json", JSON.stringify(users, null, 2), "utf8");
    }
}
function createuser(user) {
    const userId = user.id;
    let users = [];
    try {
        const fd = fs.readFileSync('users.json', "utf8");
        users = JSON.parse(fd || "[]");
    } catch (e) {
        users = [];
    }
    const userExists = users.find(u => u.id === userId);
    if (!userExists) {
        users.push({
            id: userId,
            username: user.username || "Anon",
            words: 0,
            warns: 0
        });
        fs.writeFileSync('users.json', JSON.stringify(users, null, 2), "utf8");
    } 
}

function getWeekKey(date) {
    const d = new Date(date);
    d.setHours(0, 0, 0, 0);
    d.setDate(d.getDate() + 4 - (d.getDay() || 7));
    const isoYear = d.getFullYear();
    const yearStart = new Date(isoYear, 0, 1);
    const weekNum = Math.ceil((((d - yearStart) / 86400000) + 1) / 7);
    return `${isoYear}-W${String(weekNum).padStart(2, '0')}`;
}

function loadStats() {
    const currentWeek = getWeekKey(new Date());
    let stats = { week: currentWeek, data: {} };

    if (fs.existsSync('stats.json')) {
        try {
            const parsed = JSON.parse(fs.readFileSync('stats.json', 'utf8'));
            if (parsed.week === currentWeek) {
                stats = parsed;
            }
        } catch (e) {
          return
        }
    }
    return stats;
}

function saveStats(stats) {
    fs.writeFileSync('stats.json', JSON.stringify(stats, null, 2), "utf8");
}
function getUsername(userId) {
    let users = [];
    try {
        users = JSON.parse(fs.readFileSync("users.json", 'utf8'));
    } catch (e) {
        users = [];
    }
    const user = users.find(u => String(u.id) === String(userId));
    return user ? user.username : userId;
}
bot.start((ctx) => {
    ctx.reply('Привет! это бот для анализа статистики вот команды: \n -топ стата (смотерть топ по статистике за неделю) \n -вся стата (сколько написали слов все учаснкики группы за неделю) ');
});
bot.on('text', (ctx, next) => {
    const messageText = ctx.message.text;
    const normalized = messageText.trim().toLowerCase();

    if (normalized.startsWith('/')) {
        return next()
    }
     if (normalized == "243") {
         ctx.reply(`
⣿⣿⣿⣿⣿⣿⣿⣿⣿⣿⣿⣿⣿⣿⣿⣿⣿⣿⣿⣿⣿ 
  __           _         _        _         _           _
 / _| __ _ ___| |_   ___| |_ __ _| |_ ___  | |__   ___ | |_ \n
| |_ / _  / __ | __ | / __| __/ _ | __/ __ | | _ \/ _ \| __| \n
|  _| (_| \__ \ |_  \__ \ || (_| | |_\__ \ | |_) | (_) | |_  \n
|_|  \__,_|___/\__| |___/\__\__,_|\__|___/ |_.__/ \___/ \__| \n

⣿⣿⣿⣿⣿⣿⣿⣿⣿⣿⣿⣿⣿⣿⣿⣿⣿⣿⣿⣿⣿
    `);
     }
    if (normalized == "вся стата") {
        const chatId = ctx.chat.id;
        const stats = loadStats();
        const chatData = stats.data[chatId] || {};

        const entries = Object.entries(chatData);

        if (entries.length === 0) {
            return ctx.reply('Пока нет данных за эту неделю в этой группе.');
        }

        const usersf = JSON.parse(fs.readFileSync(path.join(__dirname, 'users.json'), 'utf8'));

        let message = '📊 Статистика слов за неделю:\n\n';
        entries.forEach(([userId, count]) => {
            const user = usersf.find(u => String(u.id) === String(userId));
            const name = user ? user.username : userId;
            const isd = count <= 100 ? "🔴" : "✅";
            message += `@${name}: ${count} слов, 100 слов - ${isd}\n`;
        });

        ctx.reply(message);
        return;
    }

    if (normalized == "топ стата") {
        const chatId = ctx.chat.id;
        const stats = loadStats();
        const chatData = stats.data[chatId] || {};

        const sorted = Object.entries(chatData)
            .sort((a, b) => b[1] - a[1])
            .slice(0, 10);

        if (sorted.length === 0) {
            return ctx.reply('Пока нет данных за эту неделю.');
        }

        const usersf = JSON.parse(fs.readFileSync(path.join(__dirname, 'users.json'), 'utf8')); // 👈 объявлена заново здесь

        let message = '🏆 Топ участников недели:\n\n';
        sorted.forEach(([userId, count], index) => {
            const user = usersf.find(u => String(u.id) === String(userId));
            const name = user ? user.username : userId;
            message += `${index + 1}. @${name} — ${count} слов\n`;
        });

        ctx.reply(message);
        return;
    }

    createuser(ctx.from);

    const chatId = ctx.chat.id;
    const userId = ctx.from.id;
    const wordCount = messageText.split(/\s+/).filter(w => w.length > 0).length;

    const stats = loadStats();

    if (!stats.data[chatId]) {
        stats.data[chatId] = {};
    }
    stats.data[chatId][userId] = (stats.data[chatId][userId] || 0) + wordCount;
    addWordsToUser(userId, wordCount);
    saveStats(stats);
});



bot.launch();