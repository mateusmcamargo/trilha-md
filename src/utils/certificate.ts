// error codes raised by request_certificate and sign_certificate
export function certificateErrorMessage(errorCode: string | undefined) {
    switch (errorCode) {
        case '42501': return 'A matrícula não está ativa ou você não tem permissão para isso.';
        case 'P0002': return 'Certificado não encontrado.';
        case 'CT001': return 'A trilha ainda não foi concluída.';
        case 'CT002': return 'Escreva a reflexão da trilha antes de pedir o certificado.';
        case 'CT003': return 'Escolha uma mentora no seu perfil antes de pedir o certificado.';
        case 'CT004': return 'Este certificado já foi assinado.';
        default:      return 'Não foi possível concluir. Tente novamente.';
    }
}

// public page of a signed certificate
export const certificatePath = (code: string) => `/certificate/${code}`;