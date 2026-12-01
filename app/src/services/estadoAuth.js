// estadoAuth.js

import { onAuthStateChanged, onIdTokenChanged } from "firebase/auth";
import { auth } from "@/app/src/config/firebaseConfig.js"
import { MODO_LOCAL, USUARIO_LOCAL } from "@/app/src/config/modoLocal.js"

// O middleware lê o ID token do cookie "session", e o token vence em 1h: sem regravar, o dashboard
// cai em /login no meio do uso e o fetch das APIs recebe HTML. Mesmo formato do cookie gravado no login.
function gravarSessao(token) {
    document.cookie = `session=${token}; path=/; max-age=3600; secure; samesite=strict`;
}

// Toda página do dashboard importa este módulo (apiFetch), então o listener vive enquanto o dashboard está aberto.
// Com ele o Firebase renova o token antes de vencer e o cookie acompanha.
if (typeof window !== 'undefined' && !MODO_LOCAL) {
    onIdTokenChanged(auth, async (user) => {
        if (user) gravarSessao(await user.getIdToken());
    });
}

export function stateAuth() {
    if (MODO_LOCAL) return Promise.resolve(USUARIO_LOCAL);
    return new Promise((resolve) => {
        const unsubscribe = onAuthStateChanged(auth, (user) => {
            unsubscribe();
            resolve(user ? user.uid : null);
        });
    });
}

// fetch para as APIs do dashboard: envia o ID token do Firebase para o servidor validar.
export async function apiFetch(url, init = {}) {
    await stateAuth(); // espera o Firebase restaurar a sessão
    const token = await auth.currentUser?.getIdToken();
    const headers = new Headers(init.headers);
    if (token) {
        headers.set('Authorization', `Bearer ${token}`);
        // Depois de o PC dormir mais de 1h o cookie já expirou; getIdToken renova, e o cookie vai junto antes do fetch.
        if (!MODO_LOCAL) gravarSessao(token);
    }
    return fetch(url, { ...init, headers });
}
