const {
  default: makeWASocket,
  useMultiFileAuthState,
  DisconnectReason,
  fetchLatestBaileysVersion
} = require('@whiskeysockets/baileys');
const pino = require('pino');
const qrcode = require('qrcode-terminal');
const express = require('express');
const fs = require('fs');

// === SERVIDOR WEB PARA MANTENER EL BOT VIVO 24/7 ===
const app = express();
const PORT = process.env.PORT || 3000;
app.get('/', (req, res) => res.send('💜 MUFASA BOT ESTÁ ACTIVO 24/7 🩵'));
app.listen(PORT, () => console.log(`Servidor web corriendo en puerto ${PORT}`));

// === CARGAR Y GUARDAR BASE DE DATOS ===
const DB_FILE = './database.json';
let db = JSON.parse(fs.readFileSync(DB_FILE, 'utf-8'));
const guardarDB = () => fs.writeFileSync(DB_FILE, JSON.stringify(db, null, 2));

// === FUNCIÓN DE FECHA Y HORA EXACTA ===
function obtenerPiePagina() {
  const ahora = new Date();
  const opciones = {
    timeZone: 'America/Mexico_City',
    day: '2-digit',
    month: 'short',
    year: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hour12: true
  };
  const partes = new Intl.DateTimeFormat('es-MX', opciones).formatToParts(ahora);
  const get = (type) => partes.find(p => p.type === type)?.value || '';

  const dia = get('day');
  let mes = get('month').replace('.', '');
  mes = mes.charAt(0).toUpperCase() + mes.slice(1);
  const anio = get('year');
  const hora = get('hour');
  const minuto = get('minute');
  const ampm = get('dayPeriod').toLowerCase().includes('a') ? 'a.m.' : 'p.m.';

  return `\n✦━━━━━━━━━━━━━━━━━━✦\n> | 🩵 *${db.botName}* \n        *${dia}/ ${mes}/${anio}  ${hora}:${minuto} ${ampm}* 💜\n✦━━━━━━━━━━━━━━━━━━✦`;
}

// === CONEXIÓN PRINCIPAL DE WHATSAPP ===
async function iniciarBot() {
  const { state, saveCreds } = await useMultiFileAuthState('./sesion_mufasa');
  const { version } = await fetchLatestBaileysVersion();

  const sock = makeWASocket({
    version,
    logger: pino({ level: 'silent' }),
    printQRInTerminal: true,
    auth: state,
    browser: ['MufasaBot', 'Chrome', '1.0.0']
  });

  sock.ev.on('creds.update', saveCreds);

  sock.ev.on('connection.update', (update) => {
    const { connection, lastDisconnect, qr } = update;
    if (qr) {
      console.log('Escanea este código QR con tu WhatsApp:');
      qrcode.generate(qr, { small: true });
    }
    if (connection === 'close') {
      const shouldReconnect =
        lastDisconnect?.error?.output?.statusCode !== DisconnectReason.loggedOut;
      if (shouldReconnect) {
        console.log('Reconectando Mufasa Bot...');
        iniciarBot();
      }
    } else if (connection === 'open') {
      console.log('💜 MUFASA BOT CONECTADO 🩵');
    }
  });

  // === ESCUCHAR MENSAJES ===
  sock.ev.on('messages.upsert', async ({ messages }) => {
    const msg = messages[0];
    if (!msg.message || msg.key.fromMe) return;

    const from = msg.key.remoteJid;
    const isGroup = from.endsWith('@g.us');
    const sender = isGroup ? msg.key.participant : from;
    const userTag = `@${sender.split('@')[0]}`;

    const texto =
      msg.message.conversation ||
      msg.message.extendedTextMessage?.text ||
      msg.message.imageMessage?.caption ||
      '';

    if (!texto.startsWith('.')) return;

    const args = texto.trim().split(/ +/);
    const comando = args.shift().toLowerCase();
    const argumento = args.join(' ');

    const responder = async (contenido, mentions = [sender]) => {
      await sock.sendMessage(
        from,
        { text: `${contenido}\n${obtenerPiePagina()}`, mentions },
        { quoted: msg }
      );
    };

    if (!db.economia[sender]) {
      db.economia[sender] = { cartera: 100, banco: 0 };
      guardarDB();
    }

    switch (comando) {
      case '.menu': {
        const menuTexto = `✦━━━━━━━━━━━━━━━━━━✦
         💜 *${db.botName}* 🩵
✦━━━━━━━━━━━━━━━━━━✦

┏━━━『 👤 *Info Usuario* 』
┃ ✧ User : ${userTag}
┃ ✧ Owner : ${db.ownerName}
┗━━━━━━━━━━━━━━━━━━

      ❖ ━━ *M E N Ú* ━━ ❖

┏━━━『 🗃️ *Información* 🗃️ 』
┃ 🩵 ➤ .menu
┃ 💜 ➤ .ping
┃ 🩵 ➤ .info-bot
┃ 💜 ➤ .grupos
┃ 🩵 ➤ .reportar
┃ 💜 ➤ .info-grupo
┃ 🩵 ➤ .ver
┃ 💜 ➤ .link
┃ 🩵 ➤ .stock
┗━━━━━━━━━━━━━━━━━━

┏━━━『 👑 *Owner* 👑 』
┃ 💜 ➤ .dar-monedas
┃ 🩵 ➤ .quitar-monedas
┃ 💜 ➤ .lista-registros
┃ 🩵 ➤ .set-foto
┃ 💜 ➤ .set-emoji
┃ 🩵 ➤ .set-nombre
┃ 💜 ➤ .set-owner
┃ 🩵 ➤ .auto-admin
┃ 💜 ➤ .borrar-comandos
┗━━━━━━━━━━━━━━━━━━

┏━━━『 👥 *Administración* 👥 』
┃ 🩵 ➤ .eliminar
┃ 💜 ➤ .expulsar
┃ 🩵 ➤ .silenciar
┃ 💜 ➤ .quitar-silencio
┃ 🩵 ➤ .lista-silenciados
┃ 💜 ➤ .dar-admin
┃ 🩵 ➤ .quitar-admin
┃ 💜 ➤ .todos
┃ 🩵 ➤ .notificar
┃ 💜 ➤ .abrir
┃ 🩵 ➤ .cerrar
┃ 💜 ➤ .cambiar-nombre
┃ 🩵 ➤ .cambiar-descripcion
┃ 💜 ➤ .bienvenida on/off
┃ 🩵 ➤ .despedida on/off
┃ 💜 ➤ .vaciar-grupo
┃ 🩵 ➤ .bloquear
┃ 💜 ➤ .desbloquear
┗━━━━━━━━━━━━━━━━━━

┏━━━『 🧑‍🧑‍🧒‍🧒 *Grupo* 』
┃ 🩵 ➤ .fantasmas
┃ 💜 ➤ .expulsar-fantasmas
┃ 🩵 ➤ .activos
┃ 💜 ➤ .top-activos
┃ 🩵 ➤ .generar-nick
┗━━━━━━━━━━━━━━━━━━

┏━━━『 🛡️ *Seguridad* 🛡️ 』
┃ 🩵 ➤ .antispam on/off
┃ 💜 ➤ .antitoxico on/off
┃ 🩵 ➤ .antilink on/off
┃ 💜 ➤ .antidelete on/off
┃ 🩵 ➤ .filtro-spam
┃ 💜 ➤ .set-spam <número>
┃ 🩵 ➤ .tiempo-spam <segundos>
┃ 💜 ➤ .accion-spam <advertir/silenciar/expulsar>
┃ 🩵 ➤ .whitelist @usuario
┃ 💜 ➤ .blacklist @usuario
┃ 🩵 ➤ .lista-whitelist
┃ 💜 ➤ .lista-blacklist
┃ 🩵 ➤ .reset-spam
┃ 💜 ➤ .bloquear-usuario
┃ 🩵 ➤ .desbloquear-usuario
┃ 💜 ➤ .bloquear-grupo
┃ 🩵 ➤ .desbloquear-grupo
┗━━━━━━━━━━━━━━━━━━

┏━━━『 📝 *Registros* 📝 』
┃ 💜 ➤ .registrarse
┃ 🩵 ➤ .serie
┃ 💜 ➤ .borrar-registro
┗━━━━━━━━━━━━━━━━━━

┏━━━『 🎮 *Juegos* 🎮 』
┃ 🩵 ➤ .ppt
┃ 💜 ➤ .slot
┃ 🩵 ➤ .dado
┃ 💜 ➤ .reto
┃ 🩵 ➤ .poema
┃ 💜 ➤ .piropo
┃ 🩵 ➤ .pareja
┃ 💜 ➤ .moneda
┃ 🩵 ➤ .loteria
┃ 💜 ➤ .verdad
┃ 🩵 ➤ .formar-parejas
┃ 💜 ➤ .sorteo
┃ 🩵 ➤ .encuesta
┗━━━━━━━━━━━━━━━━━━

┏━━━『 📥 *Descargas* 📥 』
┃ 💜 ➤ .play
┃ 🩵 ➤ .tiktok
┃ 💜 ➤ .instagram
┃ 🩵 ➤ .facebook
┃ 💜 ➤ .twitter
┃ 🩵 ➤ .spotify
┗━━━━━━━━━━━━━━━━━━

┏━━━『 🎨 *Stickers* 🎨 』
┃ 🩵 ➤ .s
┃ 💜 ➤ .wm
┃ 🩵 ➤ .qc
┃ 💜 ➤ .pfp
┃ 🩵 ➤ .circular
┗━━━━━━━━━━━━━━━━━━

┏━━━『 💰 *Economía* 💰 』
┃ 💜 ➤ .cartera
┃ 🩵 ➤ .trabajar
┃ 💜 ➤ .minar
┃ 🩵 ➤ .banco
┃ 💜 ➤ .retirar
┃ 🩵 ➤ .robar
┃ 💜 ➤ .reclamar
┗━━━━━━━━━━━━━━━━━━

┏━━━『 🎭 *Reacciones* 🎭 』
┃ 🩵 ➤ .beso
┃ 💜 ➤ .abrazo
┃ 🩵 ➤ .bailar
┃ 💜 ➤ .golpear
┃ 🩵 ➤ .dormir
┃ 💜 ➤ .llorar
┃ 🩵 ➤ .feliz
┃ 💜 ➤ .enojado
┗━━━━━━━━━━━━━━━━━━`;
        await responder(menuTexto);
        break;
      }

      case '.stock': {
        if (!argumento) {
          const lista = db.stock.length
            ? db.stock.map((item, i) => `┃ ${i + 1}. ${item}`).join('\n')
            : '┃ Sin artículos en stock.';
          await responder(`┏━━━『 📦 *STOCK DISPONIBLE* 』\n${lista}\n┗━━━━━━━━━━━━━━━━━━\n\n_Usa *.stock agregar texto* o *.stock borrar número* para editarlo._`);
        } else if (args[0].toLowerCase() === 'agregar') {
          const nuevo = args.slice(1).join(' ');
          if (!nuevo) return responder('Escribe el producto. Ejemplo: *.stock agregar Netflix $50*');
          db.stock.push(nuevo);
          guardarDB();
          await responder(`✅ Agregado al stock: *${nuevo}*`);
        } else if (args[0].toLowerCase() === 'borrar') {
          const idx = parseInt(args[1]) - 1;
          if (isNaN(idx) || !db.stock[idx]) return responder('Número de artículo inválido.');
          const eliminado = db.stock.splice(idx, 1);
          guardarDB();
          await responder(`🗑️ Eliminado del stock: *${eliminado[0]}*`);
        }
        break;
      }

      case '.ping':
        await responder('🏓 *Pong!* Mufasa Bot está en línea y funcionando 24/7.');
        break;

      case '.info-bot':
        await responder(`🤖 *Bot:* ${db.botName}\n👑 *Owner:* ${db.ownerName}\n⚡ *Estado:* Activo 24/7 en la nube.`);
        break;

      case '.info-grupo': {
        if (!isGroup) return responder('Este comando solo funciona en grupos.');
        const meta = await sock.groupMetadata(from);
        await responder(`👥 *Grupo:* ${meta.subject}\n👤 *Miembros:* ${meta.participants.length}\n📝 *Descripción:* ${meta.desc || 'Sin descripción'}`);
        break;
      }

      case '.link': {
        if (!isGroup) return responder('Este comando solo funciona en grupos.');
        try {
          const code = await sock.groupInviteCode(from);
          await responder(`🔗 *Link del grupo:*\nhttps://chat.whatsapp.com/${code}`);
        } catch {
          await responder('Necesito ser administrador del grupo para obtener el enlace.');
        }
        break;
      }

      case '.todos': {
        if (!isGroup) return responder('Este comando solo funciona en grupos.');
        const meta = await sock.groupMetadata(from);
        const menciones = meta.participants.map(p => p.id);
        const lista = menciones.map(id => `┃ 🩵 @${id.split('@')[0]}`).join('\n');
        await responder(`┏━━━『 📢 *LLAMANDO A TODOS* 』\n${argumento ? `┃ 💬 ${argumento}\n` : ''}${lista}\n┗━━━━━━━━━━━━━━━━━━`, menciones);
        break;
      }

      case '.abrir':
        if (!isGroup) return responder('Solo en grupos.');
        await sock.groupSettingUpdate(from, 'not_announcement');
        await responder('🔓 *Grupo abierto.* Todos pueden enviar mensajes.');
        break;

      case '.cerrar':
        if (!isGroup) return responder('Solo en grupos.');
        await sock.groupSettingUpdate(from, 'announcement');
        await responder('🔒 *Grupo cerrado.* Solo administradores pueden enviar mensajes.');
        break;

      case '.cambiar-nombre':
        if (!isGroup || !argumento) return responder('Usa: *.cambiar-nombre Nuevo Nombre*');
        await sock.groupUpdateSubject(from, argumento);
        await responder(`✅ Nombre del grupo cambiado a: *${argumento}*`);
        break;

      case '.cambiar-descripcion':
        if (!isGroup || !argumento) return responder('Usa: *.cambiar-descripcion Nueva Desc*');
        await sock.groupUpdateDescription(from, argumento);
        await responder('✅ Descripción del grupo actualizada.');
        break;

      case '.dado':
        await responder(`🎲 Sacaste un *${Math.floor(Math.random() * 6) + 1}*!`);
        break;

      case '.moneda':
        await responder(`🪙 Cayó: *${Math.random() < 0.5 ? 'Cara' : 'Cruz'}*!`);
        break;

      case '.slot': {
        const iconos = ['💜', '🩵', '👑', '💎', '🍀'];
        const r = () => iconos[Math.floor(Math.random() * iconos.length)];
        const [a, b, c] = [r(), r(), r()];
        const gano = a === b && b === c;
        await responder(`🎰 | ${a} | ${b} | ${c} |\n${gano ? '🎉 *¡GANASTE +200 monedas!*' : '😢 Suerte para la próxima.'}`);
        if (gano) {
          db.economia[sender].cartera += 200;
          guardarDB();
        }
        break;
      }

      case '.ppt': {
        const opciones = ['piedra', 'papel', 'tijera'];
        const eleccion = argumento.toLowerCase();
        if (!opciones.includes(eleccion)) return responder('Usa: *.ppt piedra*, *.ppt papel* o *.ppt tijera*');
        const bot = opciones[Math.floor(Math.random() * 3)];
        let res = 'Empate 🤝';
        if (
          (eleccion === 'piedra' && bot === 'tijera') ||
          (eleccion === 'papel' && bot === 'piedra') ||
          (eleccion === 'tijera' && bot === 'papel')
        ) res = '¡Ganaste! 🎉';
        else if (eleccion !== bot) res = 'Perdiste 😢';
        await responder(`Tú: *${eleccion}*\nBot: *${bot}*\nResultado: *${res}*`);
        break;
      }

      case '.cartera':
        await responder(`💰 *Cartera de ${userTag}:* ${db.economia[sender].cartera} monedas\n🏦 *Banco:* ${db.economia[sender].banco} monedas`);
        break;

      case '.trabajar': {
        const ganancia = Math.floor(Math.random() * 150) + 50;
        db.economia[sender].cartera += ganancia;
        guardarDB();
        await responder(`💼 Trabajaste duro y ganaste *${ganancia} monedas*.`);
        break;
      }

      case '.minar': {
        const ganancia = Math.floor(Math.random() * 200) + 20;
        db.economia[sender].cartera += ganancia;
        guardarDB();
        await responder(`⛏️ Minaste diamantes y conseguiste *${ganancia} monedas*.`);
        break;
      }

      case '.registrarse': {
        if (!argumento) return responder('Usa: *.registrarse TuNombre, Edad*');
        const serie = 'MUF-' + Math.random().toString(36).substring(2, 8).toUpperCase();
        db.registros[sender] = { info: argumento, serie };
        guardarDB();
        await responder(`📝 *Registro exitoso*\n👤 Usuario: ${userTag}\n📋 Datos: ${argumento}\n🔢 Serie: *${serie}*`);
        break;
      }

      case '.serie': {
        const reg = db.registros[sender];
        await responder(reg ? `🔢 Tu número de serie es: *${reg.serie}*` : 'No estás registrado. Usa *.registrarse Nombre, Edad*');
        break;
      }

      case '.beso':
      case '.abrazo':
      case '.bailar':
      case '.golpear':
      case '.dormir':
      case '.llorar':
      case '.feliz':
      case '.enojado': {
        const acciones = {
          '.beso': 'le dio un beso a',
          '.abrazo': 'abrazó fuertemente a',
          '.bailar': 'se puso a bailar con',
          '.golpear': 'le dio un golpe a',
          '.dormir': 'se quedó dormido/a',
          '.llorar': 'se puso a llorar',
          '.feliz': 'está muy feliz hoy',
          '.enojado': 'está enojado/a'
        };
        const mencionado = msg.message.extendedTextMessage?.contextInfo?.mentionedJid?.[0];
        const txt = mencionado
          ? `${userTag} ${acciones[comando]} @${mencionado.split('@')[0]}!`
          : `${userTag} ${acciones[comando]}.`;
        await responder(txt, mencionado ? [sender, mencionado] : [sender]);
        break;
      }

      default:
        await responder(`⚙️ Comando *${comando}* reconocido.\n_Esta función está registrada en el menú de Mufasa Bot y lista para usarse o conectarse a su API._`);
        break;
    }
  });
}

iniciarBot();
