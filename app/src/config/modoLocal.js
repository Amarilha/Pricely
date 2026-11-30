// Sem chaves do Firebase (e fora de produção) o app roda sem login, como um usuário de teste.
// Nunca vale em produção: lá, faltar a chave tem que quebrar, não liberar todo mundo como o mesmo usuário.
export const MODO_LOCAL = process.env.NODE_ENV !== 'production' && !process.env.NEXT_PUBLIC_FIREBASE_API_KEY;
export const USUARIO_LOCAL = 'usuario-local';
