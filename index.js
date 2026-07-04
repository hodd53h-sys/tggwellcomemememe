const { Telegraf } = require('telegraf');
const fs = require('fs');
require('dotenv').config();

// Проверяем наличие токена
if (!process.env.BOT_TOKEN) {
    console.error('Ошибка: ТОКЕН не найден в файле .env!');
    process.exit(1);
}

const bot = new Telegraf(process.env.BOT_TOKEN);
const CONFIG_FILE = './config.json';

// Стандартное приветствие по умолчанию
let defaultWelcome = "Приветствуем тебя в нашей группе! Рады видеть!";

// Функция для загрузки сохраненного приветствия
function loadWelcomeMessage() {
    if (fs.existsSync(CONFIG_FILE)) {
        try {
            const data = fs.readFileSync(CONFIG_FILE, 'utf8');
            const config = JSON.parse(data);
            if (config.welcomeMessage) {
                defaultWelcome = config.welcomeMessage;
            }
        } catch (err) {
            console.error('Ошибка чтения конфигурации:', err);
        }
    }
}

// Функция для сохранения нового приветствия
function saveWelcomeMessage(message) {
    try {
        fs.writeFileSync(CONFIG_FILE, JSON.stringify({ welcomeMessage: message }, null, 2));
        defaultWelcome = message;
    } catch (err) {
        console.error('Ошибка сохранения конфигурации:', err);
    }
}

// Загружаем настройки при старте
loadWelcomeMessage();

// ПУНКТ 4: Приветствие новых участников (работает для обычного входа и по инвайт-ссылкам)
bot.on('new_chat_members', (ctx) => {
    const newMembers = ctx.message.new_chat_members;

    newMembers.forEach((member) => {
        // Проверяем, чтобы бот не приветствовал самого себя
        if (member.is_bot) return;

        // Формируем имя пользователя (упоминание или имя)
        const name = member.username ? `@${member.username}` : member.first_name;

        // Отправляем приветствие в чат
        ctx.reply(`${name}, ${defaultWelcome}`);
    });
});

// КОМАНДА: +приветствие [новый текст]
bot.hears(/^\+приветствие(?:\s+(.+))?$/i, (ctx) => {
    // Проверяем, является ли отправитель администратором чата
    ctx.getChatMember(ctx.from.id).then((member) => {
        const isAdmin = ['creator', 'administrator'].includes(member.status) || ctx.chat.type === 'private';

        if (!isAdmin) {
            return ctx.reply('Эту команду могут использовать только администраторы.');
        }

        const newText = ctx.match[1];

        if (!newText) {
            return ctx.reply(`Текущее приветствие:\n"${defaultWelcome}"\n\nЧтобы изменить его, напишите:\n+приветствие [ваш новый текст]`);
        }

        // Сохраняем изменения
        saveWelcomeMessage(newText);
        ctx.reply(`✅ Приветствие успешно изменено на:\n"${newText}"`);
    }).catch((err) => {
        console.error('Ошибка проверки прав:', err);
    });
});

// Запуск бота
bot.launch()
    .then(() => console.log('Бот успешно запущен на Linux Mint!'))
    .catch((err) => console.error('Ошибка запуска бота:', err));

// Мягкая остановка при выключении процесса
process.once('SIGINT', () => bot.stop('SIGINT'));
process.once('SIGTERM', () => bot.stop('SIGTERM'));
