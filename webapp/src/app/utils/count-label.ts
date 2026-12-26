/** "1 tema", "4 temas"; el plural es opcional: "álbumes". */
export function countLabel(count: number, noun: string, plural = noun + 's'): string {
  return `${count} ${count === 1 ? noun : plural}`;
}
