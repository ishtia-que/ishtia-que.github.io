import { supabaseUrl, supabasePublishableKey } from './portfolio-config.js';

async function request(path, { token, headers, ...options } = {}) {
  const auth = token ? { Authorization: 'Bearer ' + token } : {};
  const response = await fetch(supabaseUrl + path, {
    ...options,
    headers: { apikey: supabasePublishableKey, ...auth, ...headers }
  });
  if (!response.ok) {
    const error = await response.json().catch(() => ({}));
    throw new Error(error.message || error.msg || 'Request failed (' + response.status + ')');
  }
  if (response.status === 204) return null;
  const body = await response.text();
  return body ? JSON.parse(body) : null;
}

export function signIn(email, password) {
  return request('/auth/v1/token?grant_type=password', {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password })
  });
}

export function signOut(token) {
  return request('/auth/v1/logout', { token, method: 'POST' });
}

export function loadContent(token) {
  const filter = token ? '' : '&published=eq.true';
  return request('/rest/v1/portfolio_content?select=*&kind=neq.attachment&order=position,id' + filter, { token });
}

export async function loadDocument(id,token){
  const rows=await request('/rest/v1/portfolio_content?select=content&id=eq.'+encodeURIComponent('file-'+id),{token});
  if(!rows[0]?.content.data)throw Error('Document unavailable.');
  return rows[0].content;
}

export async function saveContent(row, token) {
  if(!Array.isArray(row)&&row.kind==='entry'&&(row.content.deleted||['CV','Résumé'].includes(row.content.type))){
    const id=row.id.slice(6);
    const file=row.content.attachment;
    const attachment=file?.data?file:file?await loadDocument(id,token):{};
    const content={...row.content,attachment:file?{name:file.name,type:file.type}:null};
    row=[{...row,position:row.position??0,content},{id:'file-'+id,kind:'attachment',position:0,published:Boolean(row.published&&file),content:attachment}];
  }
  return request('/rest/v1/portfolio_content?on_conflict=id', {
    token, method: 'POST',
    headers: { 'Content-Type': 'application/json', Prefer: 'resolution=merge-duplicates,return=representation' },
    body: JSON.stringify(row)
  });
}

export async function uploadImage(file, published, token) {
  const extensions = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp' };
  const extension = extensions[file.type];
  if (!extension || file.size > 5 * 1024 * 1024) throw new Error('Choose a JPEG, PNG or WebP image up to 5 MB.');
  const bucket = published ? 'portfolio-images' : 'portfolio-drafts';
  const path = crypto.randomUUID() + '.' + extension;
  await request('/storage/v1/object/' + bucket + '/' + path, {
    token, method: 'POST', headers: { 'Content-Type': file.type }, body: file
  });
  return { bucket, path, publicUrl: published ? supabaseUrl + '/storage/v1/object/public/' + bucket + '/' + path : null };
}
