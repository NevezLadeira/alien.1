const { InteractionType, ActionRowBuilder, ModalBuilder, TextInputBuilder, TextInputStyle, ButtonBuilder, ButtonStyle, EmbedBuilder, StringSelectMenuBuilder, ChannelSelectMenuBuilder, ChannelType, StringSelectMenuOptionBuilder } = require("discord.js");
const { PageNubank } = require("../../FunctionsAll/Payments/NubankPage");
const { atualizarmessageprodutosone } = require("../../FunctionsAll/Createproduto");
const { atualizarmensagempainel } = require("../../FunctionsAll/PainelSettingsAndCreate");
const { GerarQrCode } = require("../../FunctionsAll/QrCodePersonalizado/QrCode");

function gerarPayloadPix(chave, valor, nomeRecebedor, cidadeRecebedor, identificadorTransacao = '') {
    const formatarCampo = (id, valor) => id + String(valor.length).padStart(2, '0') + valor;
    const removerAcentos = (texto) => texto.normalize("NFD").replace(/[\u0300-\u036f]/g, "");
    const nomeSanitizado = removerAcentos(nomeRecebedor).replace(/[^a-zA-Z0-9 ]/g, '').substring(0, 25);
    const cidadeSanitizada = removerAcentos(cidadeRecebedor).replace(/[^a-zA-Z0-9 ]/g, '').substring(0, 15);
    const txidSanitizado = (identificadorTransacao || '***').replace(/[^a-zA-Z0-9]/g, '').substring(0, 25);

    const payload = [
        formatarCampo('00', '01'), formatarCampo('26',
            formatarCampo('00', 'BR.GOV.BCB.PIX') +
            formatarCampo('01', chave)
        ),
        formatarCampo('52', '0000'), formatarCampo('53', '986'), formatarCampo('54', valor.toFixed(2)),
        formatarCampo('58', 'BR'), formatarCampo('59', nomeSanitizado), formatarCampo('60', cidadeSanitizada),
        formatarCampo('62',
            formatarCampo('05', txidSanitizado)
        )
    ].join('');
    const payloadComCrc = payload + '6304';
    let crc = 0xFFFF;
    for (let i = 0; i < payloadComCrc.length; i++) {
        crc ^= payloadComCrc.charCodeAt(i) << 8;
        for (let j = 0; j < 8; j++) crc = (crc & 0x8000) ? (crc << 1) ^ 0x1021 : crc << 1;
    }
    return payloadComCrc + (crc & 0xFFFF).toString(16).toUpperCase().padStart(4, '0');
}

function encontrarProdutoPorNome(array, nomeProduto) {
    for (const item of array) {
        if (item?.data?.produtos) {
            for (const produto of item.data.produtos) {
                if (produto === nomeProduto) {
                    return item.ID;
                }
            }
        }
    }
    return null;
}

let GenerateKeyRandom = function (length) {
    let result = '';
    let characters = '0123456789';
    let charactersLength = characters.length;
    for (let i = 0; i < length; i++) {
        result += characters.charAt(Math.floor(Math.random() * charactersLength));
    }
    return result;
}

module.exports = {
    name: 'interactionCreate',
    run: async (interaction, client) => {
        
        // =================================================================
        // ===== FUNÇÃO DEDICADA PARA O PAINEL DA NOWPAYMENTS =====
        // =================================================================
        async function renderNowPaymentsPanel(interaction) {
            const config = client.db.General.get('ConfigGeral.NowPayments') || {};
            const apiKey = config.apiKey || 'Não configurada.';
            const status = config.status || false;

            const embed = new EmbedBuilder()
                .setColor(status ? "#28a745" : "#dc3545")
                .setTitle("`🪙 | Configuração de Pagamento com Criptomoeda`")
                .setDescription("Gerencie a forma de pagamento via NOWPayments e o painel de depósito de saldo dos usuários.")
                .addFields(
                    { name: "Status do Método de Pagamento", value: status ? "`🟢 Ativado`" : "`🔴 Desativado`" },
                    { name: "API Key Configurada", value: `\`${apiKey === 'Não configurada.' ? apiKey : `${apiKey.substring(0, 8)}...`}\`` }
                );
            
            const row = new ActionRowBuilder().addComponents(
                new ButtonBuilder()
                    .setCustomId("nowpayments_toggle_status")
                    .setLabel(status ? "Desativar" : "Ativar")
                    .setStyle(status ? ButtonStyle.Danger : ButtonStyle.Success),
                new ButtonBuilder()
                    .setCustomId("nowpayments_set_apikey")
                    .setLabel("Configurar API Key")
                    .setStyle(ButtonStyle.Secondary),
                new ButtonBuilder()
                    .setCustomId("nowpayments_send_panel")
                    .setLabel("Enviar Painel de Depósito")
                    .setStyle(ButtonStyle.Secondary)
                    .setEmoji('📝'),
                new ButtonBuilder()
                    .setLabel("Como configurar Cripto para pagamentos")
                    .setStyle(ButtonStyle.Link)
                    .setURL("https://www.youtube.com/watch?v=Eosyii0TfIQ")
                    .setEmoji('🔗'),
                new ButtonBuilder()
                    .setCustomId("returnUpdatePagamento")
                    .setLabel("Voltar")
                    .setEmoji('1237055536885792889')
                    .setStyle(ButtonStyle.Secondary)
            );
            
            await interaction.update({ embeds: [embed], components: [row] });
        }


        // --- HANDLER PARA MENUS DE SELEÇÃO ---
        if (interaction.isStringSelectMenu() || interaction.isChannelSelectMenu()) {
            
            if (interaction.customId === 'nowpayments_select_channel') {
                const channelId = interaction.values[0];
                const channel = await client.channels.fetch(channelId);

                if (!channel || channel.type !== ChannelType.GuildText) {
                    return interaction.update({ content: '❌ Canal inválido selecionado.', components: [], embeds: [] });
                }

                const embed = new EmbedBuilder()
                    .setColor("#28a745")
                    .setTitle("` 🪙 | Área de Saldo e Depósitos`")
                    .setDescription("Use os botões abaixo para adicionar fundos à sua conta usando Criptomoedas (Litecoin) ou para verificar seu saldo atual.")
                    .setImage("https://i.imgur.com/rYYw74k.png");

                const row = new ActionRowBuilder()
                    .addComponents(
                        new ButtonBuilder()
                            .setCustomId('deposit_crypto_start')
                            .setLabel('Depositar com Cripto')
                            .setStyle(ButtonStyle.Success)
                            .setEmoji('🪙'),
                        new ButtonBuilder()
                            .setCustomId('check_crypto_balance')
                            .setLabel('Verificar Saldo')
                            .setStyle(ButtonStyle.Secondary)
                            .setEmoji('🗃️')
                    );
                
                await channel.send({ embeds: [embed], components: [row] });
                return interaction.update({ content: `✅ Painel de saldo enviado com sucesso no canal ${channel}!`, components: [], embeds: [] });
            }
            
            if (interaction.customId === 'selecttypebank') {
                await interaction.deferUpdate();
                client.db.General.set('ConfigGeral.Nubank.typebank', interaction.values[0]);
                return await PageNubank(client, interaction, 1);
            }

            if (interaction.customId === 'selecttypemoeda') {
                let moeda = interaction.values[0];
                client.db.General.set('ConfigGeral.lenguage', moeda);

                if (moeda == 'BRL') {
                    global.lenguage = { "um": "pt-BR", "dois": "BRL", "stripe": "brl" };
                } else if (moeda == 'USD') {
                    global.lenguage = { "um": "pt-BR", "dois": "USD", "stripe": "usd" };
                } else if (moeda == 'EUR') {
                    global.lenguage = { "um": "nl-NL", "dois": "EUR", "stripe": "eur" };
                }

                await interaction.reply({ content: `Moeda selecionada com sucesso!`, ephemeral: true });
                let allprodutos = client.db.produtos.all();
                if (allprodutos.length !== 0) {
                    allprodutos.forEach(async (t) => {
                        var kkkkkkk = client.db.PainelVendas.all();
                        const idEncontrado = encontrarProdutoPorNome(kkkkkkk, t.ID);
                        if (idEncontrado !== null) {
                            atualizarmensagempainel(null, idEncontrado, client);
                        }
                        atualizarmessageprodutosone(null, client, t.ID);
                    });
                }
                return;
            }
        }

        // --- HANDLER PARA BOTÕES ---
        if (interaction.isButton()) {

            if (interaction.customId === 'ConfigNowPayments') {
                return await renderNowPaymentsPanel(interaction);
            }

            if (interaction.customId === 'nowpayments_toggle_status') {
                const statusAtual = client.db.General.get('ConfigGeral.NowPayments.status') || false;
                await client.db.General.set('ConfigGeral.NowPayments.status', !statusAtual);
                return await renderNowPaymentsPanel(interaction);
            }

            if (interaction.customId === 'nowpayments_set_apikey') {
                const modal = new ModalBuilder()
                    .setCustomId('modal_nowpayments_apikey')
                    .setTitle('Configurar API Key da NOWPayments');
                
                const apiKeyInput = new TextInputBuilder()
                    .setCustomId('apikey_input')
                    .setLabel("Cole sua API Key da NOWPayments aqui")
                    .setStyle(TextInputStyle.Short)
                    .setRequired(true);

                modal.addComponents(new ActionRowBuilder().addComponents(apiKeyInput));
                return await interaction.showModal(modal);
            }

            if (interaction.customId === 'nowpayments_send_panel') {
                const selectMenu = new ActionRowBuilder()
                    .addComponents(
                        new ChannelSelectMenuBuilder()
                            .setCustomId('nowpayments_select_channel')
                            .setPlaceholder('Selecione o canal para enviar o painel')
                            .addChannelTypes(ChannelType.GuildText)
                    );
                
                return await interaction.update({
                    content: 'Por favor, selecione abaixo o canal onde o painel de depósito deve ser enviado.',
                    embeds: [],
                    components: [selectMenu]
                });
            }
            
            if (interaction.customId.startsWith('copiar_produto_')) {
                const idDaCompra = interaction.customId.replace('copiar_produto_', '');
                const produtos = client.db.StatusCompras.get(`${idDaCompra}.produtosEntregues`);
                if (produtos) {
                    return await interaction.reply({ content: produtos, ephemeral: true });
                }
                return await interaction.reply({ content: "Não foi possível encontrar os produtos para copiar.", ephemeral: true });
            }

            if (interaction.customId === 'ConfigMoedaPay') {
                let moeda = client.db.General.get('ConfigGeral.lenguage');
                let components = new ActionRowBuilder().addComponents(
                    new StringSelectMenuBuilder().setCustomId('selecttypemoeda').setPlaceholder('Selecione o tipo de moeda').addOptions([
                        { label: 'R$', value: 'BRL', description: 'Moeda Real.', default: moeda == 'BRL' },
                        { label: '$', value: 'USD', description: 'Moeda Dólar.', default: moeda == 'USD' },
                        { label: '€', value: 'EUR', description: 'Moeda Euro.', default: moeda == 'EUR' }
                    ])
                );
                let components2 = new ActionRowBuilder().addComponents(new ButtonBuilder().setCustomId('returnUpdatePagamento').setEmoji('1237055536885792889').setStyle(ButtonStyle.Secondary));
                return await interaction.update({ components: [components, components2], content: '' });
            }

            if (interaction.customId === 'ConfigNuBankImap') {
                return await PageNubank(client, interaction);
            }

            if (interaction.customId === 'nubankStatus') {
                const statusAtual = client.db.General.get('ConfigGeral.Nubank.status') || false;
                client.db.General.set('ConfigGeral.Nubank.status', !statusAtual);
                return await PageNubank(client, interaction);
            }

            if (interaction.customId === 'nubankConfig') {
                const modal = new ModalBuilder().setCustomId('modalimapnubank').setTitle(`⚙️ | Configurar IMAP`);
                const emailInput = new TextInputBuilder().setCustomId('email').setLabel("Qual seu e-mail do Gmail?").setStyle(TextInputStyle.Short).setPlaceholder('seuemail@gmail.com').setValue(client.db.General.get('ConfigGeral.Nubank.email') || '').setRequired(true);
                const senhaInput = new TextInputBuilder().setCustomId('senha').setLabel("Qual sua SENHA DE APLICATIVO?").setStyle(TextInputStyle.Short).setPlaceholder('Cole aqui a senha de 16 dígitos.').setValue(client.db.General.get('ConfigGeral.Nubank.senha') || '').setRequired(true);
                modal.addComponents(new ActionRowBuilder().addComponents(emailInput), new ActionRowBuilder().addComponents(senhaInput));
                return await interaction.showModal(modal);
            }

            if (interaction.customId === 'checkoultNubankImap') {
                const resultado = interaction.channel.topic.replace('carrinho_', '');
                if (resultado !== interaction.user.id) return interaction.deferUpdate();

                const buttonCarregando = new ActionRowBuilder().addComponents(new ButtonBuilder().setCustomId('carregando').setLabel('Gerando...').setStyle(2).setDisabled(true));
                await interaction.update({ content: `Gerando pagamento...`, embeds: [], components: [buttonCarregando] });

                const gg = client.db.Carrinho.get(interaction.channel.topic);
                const pagamentosPendentes = client.db.Pagamentos.all().filter(p => p.data.Type === 'nubank' && (Date.now() - p.data.dateCreated) < (10 * 60 * 1000));
                const valoresUtilizados = pagamentosPendentes.map(p => parseFloat(p.data.price));
                let valorFinal = parseFloat(gg.totalpicecar);

                while (valoresUtilizados.includes(valorFinal)) {
                    valorFinal = parseFloat((valorFinal + 0.01).toFixed(2));
                }

                client.db.Carrinho.set(`${interaction.channel.topic}.totalpicecar`, valorFinal.toFixed(2));
                const chavePix = client.db.General.get('ConfigGeral.Nubank.email');
                const nomeRecebedor = interaction.guild.name;
                const cidadeRecebedor = 'BRASIL';
                const identificadorTransacao = GenerateKeyRandom(12);
                const payloadPix = gerarPayloadPix(chavePix, valorFinal, nomeRecebedor, cidadeRecebedor, identificadorTransacao);

                const buffer = await GerarQrCode(payloadPix, client);
                const attachment = new AttachmentBuilder(buffer, { name: "payment.png" });

                client.db.Pagamentos.set(interaction.channel.topic, { Type: 'nubank', BodyCompra: identificadorTransacao, user: interaction.user.id, ID: interaction.channel.topic, pixcopiaecola: payloadPix, CanalID: interaction.channel.id, price: valorFinal.toFixed(2), dateCreated: Date.now() });

                const row = new ActionRowBuilder().addComponents(
                    new ButtonBuilder().setCustomId("pixcopiaecola182381371").setLabel('PIX Copia e Cola').setEmoji(`1233200554252042260`).setStyle(2),
                    new ButtonBuilder().setCustomId("stopcompracancellastfase").setLabel('Cancelar').setEmoji(`1229787813046915092`).setStyle(4)
                );
                
                const t = client.db.Carrinho.get(`${interaction.channel.topic}.produtos`);
                let logmessage6 = '';
                t.forEach(produto => {
                    const key = Object.keys(produto)[0];
                    const valor = parseFloat(client.db.produtos.get(`${key}.settings.price`)) * parseInt(produto[key].qtd);
                    logmessage6 += `\`${produto[key].qtd}x - ${produto[key].name}\` → \`${valor.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}\`\n`;
                });
                
                if (valorFinal.toFixed(2) !== parseFloat(gg.totalpicecar).toFixed(2)) {
                    const taxa = valorFinal - parseFloat(gg.totalpicecar);
                    logmessage6 += `\`Taxa de identificação\` → \`${taxa.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}\`\n`;
                }

                let colorHex = client.db.General.get(`ConfigGeral.ColorEmbed`);
                let color = (colorHex === '#008000') ? 0x00FF00 : parseInt(colorHex.replace('#', ''), 16);

                const embedPagamento = new EmbedBuilder().setColor(color).setTitle(`Pagamento via ${client.db.General.get('ConfigGeral.Nubank.typebank') === 'nubank' ? 'Nubank' : 'PicPay'}`).setDescription(`**Total a Pagar: ${valorFinal.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}**\n\n- Efetue o pagamento e aguarde a aprovação automática.`).addFields({ name: 'Resumo da Compra', value: logmessage6 }).setImage('attachment://payment.png').setFooter({ text: `ID da Transação: ${identificadorTransacao}` });
                await interaction.editReply({ content: `${interaction.user}`, embeds: [embedPagamento], components: [row], files: [attachment] });

                const embedLog = new EmbedBuilder().setAuthor({ name: `Pedido solicitado`, iconURL: 'https://cdn.discordapp.com/emojis/1230562913790595133.webp' }).setColor('Yellow').setDescription(`Usuário ${interaction.user} solicitou um pedido.`).setFields({ name: `Detalhes:`, value: logmessage6 }, { name: `Valor para Aprovação:`, value: `\`${valorFinal.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}\``}, { name: `ID do Pedido`, value: `\`${identificadorTransacao}\`` }, { name: `Forma de Pagamento`, value: `\`IMAP - ${client.db.General.get('ConfigGeral.Nubank.typebank')}\`` }).setFooter({ text: `${interaction.guild.name}`, iconURL: interaction.guild.iconURL({ dynamic: true }) }).setTimestamp();
                
                let msglog;
                try {
                    const channelLog = await client.channels.fetch(client.db.General.get('ConfigGeral.ChannelsConfig.ChannelLogAdm'));
                    msglog = await channelLog.send({ embeds: [embedLog] });
                } catch (error) { console.error("Não foi possível enviar o log de compra."); }
                
                client.db.StatusCompras.set(`${identificadorTransacao}`, { Status: 'Pendente', user: interaction.user.id, GuildServerID: interaction.guild.id, ID: interaction.channel.topic, canal: msglog?.channel?.id, msg: msglog?.id, type: 'IMAP' });
            }
        }
        
        // --- HANDLER PARA MODAIS ---
        if (interaction.type === InteractionType.ModalSubmit) {
            
            if (interaction.customId === 'modal_nowpayments_apikey') {
                const apiKey = interaction.fields.getTextInputValue('apikey_input');
                await client.db.General.set('ConfigGeral.NowPayments.apiKey', apiKey);
                return await renderNowPaymentsPanel(interaction);
            }

            if (interaction.customId === 'modalimapnubank') {
                await interaction.deferUpdate();
                const email = interaction.fields.getTextInputValue('email');
                const senha = interaction.fields.getTextInputValue('senha');
                await client.db.General.set('ConfigGeral.Nubank.email', email);
                await client.db.General.set('ConfigGeral.Nubank.senha', senha);
                return await PageNubank(client, interaction, 1);
            }
        }
        
        // --- HANDLER PARA COMANDOS SLASH ---
        if (interaction.isChatInputCommand()) {
            const cmd = client.slashCommands.get(interaction.commandName);
            if (!cmd) return;
            if (!interaction.guild) return;
            interaction.member = interaction.guild.members.cache.get(interaction.user.id);
            try {
                await cmd.run(client, interaction);
            } catch (error) {
                console.error(`Erro ao executar o comando ${interaction.commandName}:`, error);
                if (interaction.replied || interaction.deferred) {
                    await interaction.followUp({ content: '❌ Ocorreu um erro ao executar este comando!', ephemeral: true });
                } else {
                    await interaction.reply({ content: '❌ Ocorreu um erro ao executar este comando!', ephemeral: true });
                }
            }
        }
    }
};