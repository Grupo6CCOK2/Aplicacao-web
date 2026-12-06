export class ApiError extends Error {
  constructor(message, status = 0) { super(message); this.status = status; }
}
export function createApi({ baseUrl = '/api', fetchImpl = (...args) => fetch(...args), onUnauthorized = () => {} } = {}) {
  return async (path, { method = 'GET', body, signal } = {}) => {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 12000);
    try {
      const response = await fetchImpl(`${baseUrl.replace(/\/$/, '')}${path}`, { method, credentials: 'include', signal: signal || controller.signal, headers: body === undefined ? { Accept: 'application/json' } : { Accept: 'application/json', 'Content-Type': 'application/json' }, ...(body === undefined ? {} : { body: JSON.stringify(body) }) });
      const text = await response.text();
      let data; try { data = text ? JSON.parse(text) : null; } catch { data = null; }
      if (!response.ok) {
        if (response.status === 401 && path !== '/clientes/login') onUnauthorized();
        const mensagem = response.status === 401 ? 'E-mail ou senha inválidos, ou sessão expirada.' : response.status === 403 ? 'Você não tem permissão para realizar esta ação.' : response.status === 409 ? 'Já existe um cadastro ou reserva com esses dados.' : [502, 503, 504].includes(response.status) ? 'Não foi possível conectar ao servidor. Verifique se o Java e o banco estão em execução.' : response.status >= 500 ? 'O servidor não conseguiu concluir a solicitação. Tente novamente.' : data?.detail || data?.message || 'Confira os dados informados e tente novamente.';
        throw new ApiError(mensagem, response.status);
      }
      return data;
    } catch (error) {
      if (error instanceof ApiError) throw error;
      throw new ApiError('Não foi possível conectar ao servidor. Verifique se o Java e o banco estão em execução.');
    } finally { clearTimeout(timer); }
  };
}
export const request = createApi({ baseUrl: import.meta.env?.VITE_API_URL || '/api', onUnauthorized: () => window.dispatchEvent(new Event('fred-session-expired')) });
