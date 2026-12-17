import api from './client';

const data = (request) => request.then((response) => response.data);

export const register = (body) => data(api.post('/user/register', body));
export const login = (body) => data(api.post('/user/login', body));
export const getMe = () => data(api.get('/user/me'));
export const searchUsers = (q) => data(api.get('/user/search', { params: { q } }));

export const listConversations = () => data(api.get('/conversation'));
export const openDirect = (userId) => data(api.post('/conversation/direct', { userId }));
export const createGroup = (name, memberIds) => data(api.post('/conversation/group', { name, memberIds }));
export const sendMessage = (conversationId, text) =>
  data(api.post(`/conversation/${conversationId}/messages`, { text }));
export const listMessages = (conversationId, before) =>
  data(api.get(`/conversation/${conversationId}/messages`, { params: before ? { before } : {} }));
