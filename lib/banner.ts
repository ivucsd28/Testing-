/** The pixel letters of the SIC website's banner: two characters per pixel and a one-character drop shadow. */
const FONT: Record<string, string[]> = {
  "/": ["..#", "..#", ".#.", "#..", "#.."], "-": ["...", "...", "###", "...", "..."], " ": ["..", "..", "..", "..", ".."],
  A: [".##.", "#..#", "####", "#..#", "#..#"], E: ["####", "#...", "###.", "#...", "####"], K: ["#..#", "#.#.", "##..", "#.#.", "#..#"],
  L: ["#...", "#...", "#...", "#...", "####"], N: ["#...#", "##..#", "#.#.#", "#..##", "#...#"], O: [".##.", "#..#", "#..#", "#..#", ".##."],
  P: ["###.", "#..#", "###.", "#...", "#..."], R: ["###.", "#..#", "###.", "#.#.", "#..#"], S: [".###", "#...", ".##.", "...#", "###."],
  T: ["#####", "..#..", "..#..", "..#..", "..#.."], U: ["#..#", "#..#", "#..#", "#..#", ".##."], W: ["#...#", "#...#", "#.#.#", "##.##", "#...#"],
  _: ["##", "##", "##", "##", "##"], // the cursor
};
export type Run = { cls: "" | "c" | "t" | "s" | "k"; text: string };

/** Rows of same-coloured runs. `lines` are centred on each other; a word starting with / is drawn brighter. */
export function banner(lines: string[]): { cols: number; rows: Run[][] } {
  const wide = (l: string) => [...l].reduce((n, ch) => n + (FONT[ch][0].length + 1) * 2, 0);
  const cols = Math.max(...lines.map(wide)) + 1;
  const grid = Array.from({ length: lines.length * 7 - 1 }, () => Array<Run["cls"]>(cols).fill(""));
  lines.forEach((line, li) => {
    let x = Math.floor((cols - wide(line)) / 2), bright = false;
    for (const ch of line) {
      if (ch === "/") bright = true;
      if (ch === " ") bright = false;
      const g = FONT[ch];
      g.forEach((row, r) => [...row].forEach((dot, c) => { if (dot === "#") grid[li * 7 + r][x + c * 2] = grid[li * 7 + r][x + c * 2 + 1] = ch === "_" ? "k" : bright ? "c" : "t"; }));
      x += (g[0].length + 1) * 2;
    }
  });
  const lit = (c?: string) => c === "c" || c === "t";
  const rows = grid.map((row, r) => {
    const runs: Run[] = [];
    row.forEach((v, c) => {
      const cls = v || (r && lit(grid[r - 1][c - 1]) ? "s" : "");
      const text = cls === "" ? " " : cls === "s" ? ":" : "#";
      if (runs.at(-1)?.cls === cls) runs.at(-1)!.text += text; else runs.push({ cls, text });
    });
    return runs;
  });
  return { cols, rows };
}
