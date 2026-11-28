// error codes raised by save_event_reflection and save_trail_reflection
export function reflectionErrorMessage(errorCode: string | undefined) {
    switch (errorCode) {
        case '22023': return 'Escolha uma nota de 1 a 5.';
        case '42501': return 'Sua matrícula nesta trilha não está ativa.';
        case 'RF001': return 'Só dá para avaliar um encontro com presença confirmada.';
        case 'RF002': return 'Conclua todas as atividades da trilha antes de avaliar.';
        case 'RF003': return 'Conte como foi a trilha para você.';
        default:      return 'Não foi possível salvar. Tente novamente.';
    }
}