export const CLUES = {
  artistEnName: 'jianing',
  studioDoorNum: '0426',
  extraGossip: '（八卦）Andy 曾匿名與家寧互嗆，線索藏在另一個支線哦！'
};

export const LOCK_AFTER = 3;

export function buildExpectedPassword(teamId) {
  const name = String(CLUES.artistEnName || '').trim().toLowerCase();
  const num = String(CLUES.studioDoorNum || '').trim();
  return `${name}@${num}-${teamId}`;
}

