/** The configured locale an `Accept-Language` header asks for first, if there is one. */
export function preferredLocale(
  header: string | undefined,
  locales: readonly string[],
): string | undefined {
  const wanted = (header ?? '')
    .split(',')
    .map(entry => {
      const [tag = '', ...params] = entry.split(';').map(part => part.trim().toLowerCase());
      const quality = params.find(param => param.startsWith('q='));

      return { tag, quality: quality === undefined ? 1 : Number(quality.slice(2)) };
    })
    .filter(({ tag, quality }) => tag !== '' && quality > 0)
    .sort((a, b) => b.quality - a.quality);

  for (const { tag } of wanted) {
    const match =
      locales.find(locale => locale.toLowerCase() === tag) ??
      locales.find(locale => locale.toLowerCase().split('-')[0] === tag.split('-')[0]);

    if (match !== undefined) {
      return match;
    }
  }

  return undefined;
}
