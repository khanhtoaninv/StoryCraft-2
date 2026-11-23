// Địa chỉ các màn tài khoản (mốc 11). Nằm trên hash như các màn khác của app (#/c/…, #/play/…).
export type AccountRoute =
  | { k: 'login' }
  | { k: 'invite'; token: string }
  | { k: 'hub' }
  | { k: 'sys' }
  | { k: 'school'; sid: string }
  | { k: 'class'; sid: string; cid: string }
  | { k: 'teach' }
  | { k: 'cards' }
  | { k: 'kho' }
  | { k: 'review' }
  | { k: 'curricula' }
  | { k: 'storyline'; id: string }
  | { k: 'import' }
  | { k: 'accessLog'; sid: string };

export function parseAccountHash(hash: string): AccountRoute | null {
  const h = hash.replace(/^#/, '');
  if (h === '/dang-nhap') return { k: 'login' };
  if (h === '/tai-khoan') return { k: 'hub' };
  if (h === '/he-thong') return { k: 'sys' };
  if (h === '/lop') return { k: 'teach' };
  if (h === '/the') return { k: 'cards' };
  if (h === '/kho') return { k: 'kho' };
  if (h === '/cho-duyet') return { k: 'review' };
  if (h === '/giao-trinh') return { k: 'curricula' };
  if (h === '/dua-len') return { k: 'import' };
  let m = /^\/moi\/([\w-]+)$/.exec(h);
  if (m) return { k: 'invite', token: m[1] };
  m = /^\/sl\/([\w-]+)$/.exec(h);
  if (m) return { k: 'storyline', id: m[1] };
  m = /^\/truong\/([\w-]+)\/nhat-ky$/.exec(h);
  if (m) return { k: 'accessLog', sid: m[1] };
  m = /^\/truong\/([\w-]+)\/lop\/([\w-]+)$/.exec(h);
  if (m) return { k: 'class', sid: m[1], cid: m[2] };
  m = /^\/truong\/([\w-]+)$/.exec(h);
  if (m) return { k: 'school', sid: m[1] };
  return null;
}

export const go = (hash: string) => {
  location.hash = hash;
};
