// error codes raised by join_edition
export function joinEditionErrorMessage(errorCode: string | undefined) {
    switch (errorCode) {
        case 'P0002': return 'Código de acesso inválido.';
        case 'EN001': return 'Você já concluiu essa trilha. Peça à sua mentora o código da próxima!';
        case 'EN002': return 'Sua matrícula nessa trilha foi encerrada. Fale com a sua mentora.';
        case 'EN003': return 'Você já está em uma trilha. Conclua a trilha atual antes de entrar em outra.';
        default:      return 'Não foi possível entrar na trilha. Tente novamente.';
    }
}

// ?edition= of the mentee pages in the mentor's area: opens one specific trail
export const editionQuery = (editionId: string | undefined) =>
    editionId ? `?edition=${encodeURIComponent(editionId)}` : '';