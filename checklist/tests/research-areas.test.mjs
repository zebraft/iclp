import test from 'node:test';
import assert from 'node:assert/strict';
import {researchAreaText,filterBook} from '../lib/research-areas.mjs';
test('bilingual labels distinguish comparative fit and remain searchable',()=>{
 const researchAreas=[{zh:'康德倫理學',en:'Kantian ethics',fit:'direct'},{zh:'心性論',en:'Moral psychology',fit:'comparative'}];
 assert.equal(researchAreaText(researchAreas),'康德倫理學 / Kantian ethics；心性論 / Moral psychology（比較或方法關聯 / comparative or methodological）');
 const book={title:'Example title',author:'Example author',isbn:'123',researchAreas,reason:'private staff note'};
 for(const query of ['康德','KANTIAN','Moral psychology','123'])assert.equal(filterBook(book,query),true);
 assert.equal(filterBook(book,'private staff'),false);
 assert.equal(filterBook({...book,researchAreas:undefined},'Example'),true);
});
