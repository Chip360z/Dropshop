const fs = require('fs');
let t = fs.readFileSync('src/server.js', 'utf8');

const apiRoutes = \
// ==========================================
// ?? API MARKETING IA (GEMINI)
// ==========================================
app.get('/api/marketing-ia/campanhas', async (req, res) => {
  try {
    const [rows] = await pool.query("SELECT * FROM campanhas_ia WHERE status = 'pendente_aprovacao' ORDER BY data_criacao DESC");
    res.json(rows);
  } catch (error) {
    res.status(500).json({ error: 'Erro ao buscar campanhas' });
  }
});

app.post('/api/marketing-ia/campanhas/:id/aprovar', async (req, res) => {
  try {
    const { id } = req.params;
    // 1. Atualiza o status da campanha
    await pool.query("UPDATE campanhas_ia SET status = 'aprovada' WHERE id = ?", [id]);
    
    // 2. Busca o desconto da campanha
    const [rows] = await pool.query("SELECT desconto FROM campanhas_ia WHERE id = ?", [id]);
    const desconto = rows[0]?.desconto || 0;
    
    // 3. Aplica o desconto em produtos (ex: produtos sem tag de 'Esgotado')
    // Nota: Em um cenario real teriamos uma flag para reverter o desconto depois
    if (desconto > 0) {
      await pool.query(
        "UPDATE produtos SET precoAntigo = preco, preco = preco * (1 - ? / 100), tags = 'Promoção IA' WHERE (tags IS NULL OR tags NOT LIKE '%Esgotado%') AND (tags NOT LIKE '%Promo%')",
        [desconto]
      );
    }
    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ error: 'Erro ao aprovar campanha' });
  }
});

app.post('/api/marketing-ia/campanhas/:id/rejeitar', async (req, res) => {
  try {
    await pool.query("UPDATE campanhas_ia SET status = 'rejeitada' WHERE id = ?", [req.params.id]);
    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ error: 'Erro ao rejeitar campanha' });
  }
});
\;

t = t.replace('// Exportar conversas para arquivo Word', apiRoutes + '\n\n// Exportar conversas para arquivo Word');
fs.writeFileSync('src/server.js', t);
