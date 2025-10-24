const { StringSelectMenuBuilder, EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle } = require("discord.js");
const { getSaudacao } = require('../PermissionAPI/PermissionGet');

async function PageNubank(client, interaction, a) {
    let typebank = client.db.General.get('ConfigGeral.Nubank.typebank');
    let status = client.db.General.get('ConfigGeral.Nubank.status') === true;
    let emoji, label, buttonColor;

    if (status) {
        statusText = `\`🟢 Ligado\``;
        emoji = "<:desligar:1238978047504547871>";
        label = 'Desligar IMAP';
        buttonColor = ButtonStyle.Danger; // Usando a enumeração para clareza
    } else {
        statusText = `\`🔴 Desligado\``;
        emoji = "<:Ligado:1238977621220655125>";
        label = 'Ligar IMAP';
        buttonColor = ButtonStyle.Success;
    }

    const embed = new EmbedBuilder()
        .setColor(status ? 'Green' : 'Red')
        .setTitle('⚙️ Painel de Pagamento via IMAP')
        .setDescription(`${getSaudacao()} ${interaction.user.username}, aqui você pode configurar o sistema de pagamento automático via leitura de e-mails para **Nubank** e **PicPay**.\n\nPara que o sistema funcione, você precisa criar uma **senha de aplicativo** no seu Gmail. Clique no botão de instruções para ver o tutorial.`)
        .addFields(
            {
                name: `ℹ️ Informações Atuais`,
                value: `**Status:** ${statusText}\n` +
                       `**Banco Selecionado:** \`${typebank ? (typebank.charAt(0).toUpperCase() + typebank.slice(1)) : 'Nenhum'}\`\n` +
                       `**E-mail Configurado:** \`${client.db.General.get('ConfigGeral.Nubank.email') || 'Não configurado'}\`\n` +
                       `**Senha de App:** \`${client.db.General.get('ConfigGeral.Nubank.senha') ? '********' : 'Não configurada'}\``, // Oculta a senha por segurança
                inline: false
            }
        );

    // Linha de botões de Ação e Configuração
    const components1 = new ActionRowBuilder().addComponents(
        new ButtonBuilder()
            .setCustomId('nubankStatus')
            .setLabel(label)
            .setEmoji(emoji)
            .setStyle(buttonColor),
        new ButtonBuilder()
            .setCustomId('nubankConfig')
            .setLabel('Configurar Credenciais')
            .setEmoji('📝')
            .setStyle(ButtonStyle.Secondary),
        // ================== BOTÃO NOVO ADICIONADO AQUI ==================
        new ButtonBuilder()
            .setLabel('Instruções')
            .setEmoji('📖')
            .setStyle(ButtonStyle.Link)
            .setURL('https://drive.google.com/drive/folders/1XR39fHozjjcAvbpxn2t-_g77osRFYYAa?usp=sharing')
        // =================================================================
    );

    // Linha de botões de Seleção e Voltar
    const components2 = new ActionRowBuilder().addComponents(
        new StringSelectMenuBuilder()
            .setCustomId('selecttypebank')
            .setPlaceholder('Selecione o banco para recebimento')
            .addOptions([
                {
                    label: 'Nubank',
                    description: 'Receber pagamentos via PIX do Nubank',
                    value: 'nubank',
                    emoji: '🟣',
                    default: typebank === 'nubank'
                },
                {
                    label: 'PicPay',
                    description: 'Receber pagamentos via PIX do PicPay',
                    value: 'picpay',
                    emoji: '🟢',
                    default: typebank === 'picpay'
                }
            ])
    );

    const components3 = new ActionRowBuilder().addComponents(
        new ButtonBuilder()
            .setCustomId('returnUpdatePagamento') // Supondo que isso volte para um menu anterior
            .setLabel('Voltar')
            .setEmoji('⬅️')
            .setStyle(ButtonStyle.Secondary)
    );

    const replyOptions = {
        content: ``,
        embeds: [embed],
        components: [components1, components2, components3]
    };

    if (a === 1) { // 'a' indica que é uma atualização de uma interação anterior
        return await interaction.editReply(replyOptions);
    }

    await interaction.update(replyOptions);
}

module.exports = {
    PageNubank
};