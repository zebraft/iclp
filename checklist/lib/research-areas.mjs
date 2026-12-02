export function researchAreaText(areas=[]){
 return areas.map(a=>a.zh+' / '+a.en+(a.fit==='comparative'?'（比較或方法關聯 / comparative or methodological）':'')).join('；');
}
export function filterBook(book,query){
 return [book.title,book.author,book.isbn,researchAreaText(book.researchAreas)].join(' ').toLocaleLowerCase().includes(query.toLocaleLowerCase());
}
