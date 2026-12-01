import { test } from 'node:test';
import assert from 'node:assert/strict';
import { lerFeed, montarSecao } from '../services/noticias.js';

test('lê RSS e Atom, decodifica entidades e tira a fonte do título do Google', () => {
  const rss = `<rss><channel><item><title><![CDATA[Selic cai &amp; crédito sobe - Agência X]]></title>
    <link>https://g.co/1</link><pubDate>Mon, 01 Dec 2026 10:00:00 GMT</pubDate><source url="x">Agência X</source></item></channel></rss>`;
  const atom = `<feed><entry><title>MEI tem novo prazo</title><link href="https://gov.br/a"/><updated>2026-11-30T12:00:00Z</updated></entry></feed>`;
  assert.deepEqual(lerFeed(rss), [{ titulo: 'Selic cai & crédito sobe', link: 'https://g.co/1', data: '2026-12-01T10:00:00.000Z', fonte: 'Agência X' }]);
  assert.equal(lerFeed(atom, 'Receita')[0].fonte, 'Receita');
  assert.equal(lerFeed(atom)[0].link, 'https://gov.br/a');
});

test('descarta link que não é http (evita javascript: na tela)', () => {
  assert.equal(lerFeed('<item><title>x</title><link>javascript:alert(1)</link></item>').length, 0);
});

test('seção: bloqueia cripto/bolsa, aplica o filtro, tira repetidas e ordena', () => {
  const n = (titulo, data) => ({ titulo, link: 'https://a', data, fonte: '' });
  const s = montarSecao([[n('Bitcoin dispara', '2026-12-01'), n('Juros para pequenas empresas', '2026-11-01')], [n('Juros para pequenas empresas', '2026-11-02'), n('Selic mantida', '2026-11-20'), n('Futebol', '2026-12-01')]], { filtro: /juros|selic/i });
  assert.deepEqual(s.map((x) => x.titulo), ['Selic mantida', 'Juros para pequenas empresas']);
});
