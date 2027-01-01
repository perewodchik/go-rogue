// Книги, на которые ссылаются занятия. В занятиях записано короткое имя и страницы.
export const BOOKS: Record<string, { name: string }> = {
  basic: { name: '38 Basic Joseki, Косуги и Дэвис' },
  beginning: { name: 'In the Beginning, Исигурэ' },
  death: { name: 'Life and Death, Дэвис' },
  chikun: { name: 'All About Life and Death, Чо Чикун' },
  endgame: { name: 'The Endgame, Огава и Дэвис' },
  attack: { name: 'Attack and Defense, Исида и Дэвис' },
}

/** 'basic 52; beginning 20–23' по книгам. */
export const pagesOf = (book: string): { name: string; pages: string }[] =>
  book.split('; ').map((own) => {
    const [id, ...pages] = own.split(' ')
    return { name: BOOKS[id!]!.name, pages: pages.join(' ') }
  })
