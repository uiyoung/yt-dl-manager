export function formatBytes(n: number | null | undefined): string {
  if (n == null || !isFinite(n)) return '';
  const u = ['B', 'KB', 'MB', 'GB', 'TB'];
  let i = 0;
  while (n >= 1024 && i < u.length - 1) {
    n /= 1024;
    i++;
  }
  return `${n.toFixed(i === 0 ? 0 : 1)} ${u[i]}`;
}

export function formatDuration(sec: number | null | undefined): string {
  if (sec == null || !isFinite(sec)) return '';
  sec = Math.round(sec);
  const h = Math.floor(sec / 3600);
  const m = Math.floor((sec % 3600) / 60);
  const s = sec % 60;
  const pad = (x: number) => String(x).padStart(2, '0');
  return h > 0 ? `${h}:${pad(m)}:${pad(s)}` : `${m}:${pad(s)}`;
}

export function formatDate(unix: number | null | undefined): string {
  if (!unix) return '';
  const d = new Date(unix * 1000);
  return d.toLocaleString('en-US', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export const thumbUrl = (videoId: string) => `https://i.ytimg.com/vi/${videoId}/mqdefault.jpg`;

/** 구간 시간 표시: 90 → "1:30", 3725.5 → "1:02:05.5" (0.1초 단위) */
export function formatTime(sec: number): string {
  const tenths = Math.round(sec * 10);
  const whole = Math.floor(tenths / 10);
  const frac = tenths % 10;
  return formatDuration(whole) + (frac ? `.${frac}` : '');
}

/**
 * 시간 입력칸에 보여줄 모양: 1시간 넘는 영상은 "0:01:30", 짧은 영상은 "01:30" (0.1초 단위).
 * 짧은 영상이라도 1시간이 넘는 값은 시·분·초로 쓴다.
 */
export function formatTimeField(sec: number, long: boolean): string {
  const tenths = Math.round(sec * 10);
  const whole = Math.floor(tenths / 10);
  const frac = tenths % 10;
  const h = Math.floor(whole / 3600);
  const m = Math.floor((whole % 3600) / 60);
  const s = whole % 60;
  const pad = (x: number) => String(x).padStart(2, '0');
  const base = long || h > 0 ? `${h}:${pad(m)}:${pad(s)}` : `${pad(m)}:${pad(s)}`;
  return base + (frac ? `.${frac}` : '');
}

/**
 * 시간 입력칸 자동 포매팅: 숫자만 쳐도 오른쪽부터 채워서 ":"를 알아서 넣는다.
 * "130" → "01:30", "10530" → "1:05:30", 1시간 넘는 영상(long)은 "130" → "0:01:30".
 * "."을 치면 그 뒤 한 자리를 0.1초로 쓴다. 숫자가 없으면 빈 문자열.
 */
export function maskTimeInput(raw: string, long: boolean): string {
  const dotIndex = raw.indexOf('.');
  const wholeRaw = dotIndex < 0 ? raw : raw.slice(0, dotIndex);
  const fracDigit = dotIndex < 0 ? '' : raw.slice(dotIndex + 1).replace(/\D/g, '').slice(0, 1);
  // 앞쪽 0은 의미가 없으므로 지우고, 시·분·초 최대 자릿수(h:mm:ss = 5자리)까지만 받는다
  const digits = wholeRaw.replace(/\D/g, '').replace(/^0+/, '').slice(-5);
  if (!digits && dotIndex < 0 && !/\d/.test(raw)) return '';

  const padded = digits.padStart(long || digits.length > 4 ? 5 : 4, '0');
  const secondPart = padded.slice(-2);
  const minutePart = padded.slice(-4, -2);
  const hourPart = padded.slice(0, -4);
  const base = hourPart ? `${hourPart}:${minutePart}:${secondPart}` : `${minutePart}:${secondPart}`;
  return base + (dotIndex < 0 ? '' : `.${fracDigit}`);
}

/** "90", "1:30", "1:02:05.5" 같은 시간을 초로. 읽을 수 없으면 null */
export function parseTime(text: string): number | null {
  const t = text.trim().replace(/\.$/, '');
  if (!/^\d+(:\d{1,2}){0,2}(\.\d+)?$/.test(t)) return null;
  const parts = t.split(':').map(Number);
  if (parts.slice(1).some((p) => p >= 60)) return null;
  return parts.reduce((acc, p) => acc * 60 + p, 0);
}

/** 구간 항목 표시: "1:30–2:45" */
export const formatClip = (start: number, end: number) => `${formatTime(start)}–${formatTime(end)}`;

/** 화질 높이를 표시 이름으로: 1080 → "1080p", 2160 → "2160p (4K)" */
export function formatHeight(height: number) {
  if (height >= 4320) return `${height}p (8K)`;
  if (height >= 2160) return `${height}p (4K)`;
  return `${height}p`;
}
