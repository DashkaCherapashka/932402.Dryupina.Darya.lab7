const express = require('express');
const { run, all, get } = require('./db');

const app = express();
app.use(express.json());

const PORT = process.env.PORT || 3001; 

//список статей, фильтр
app.get('/api/articles', async (req, res) => {
  try {
    let sql = 'SELECT * FROM articles';
    const params = [];

    if (req.query.published === 'true') {
      sql += ' WHERE is_published = 1';
    } else if (req.query.published === 'false') {
      sql += ' WHERE is_published = 0';
    }

    // сортировка от новых к черновикам
    sql += ' ORDER BY published_at DESC NULLS LAST, id DESC';

    const articles = await all(sql, params);
    res.json(articles);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

//создание статьи, title обязательный
app.post('/api/articles', async (req, res) => {
  try {
    const { title, content, is_published } = req.body;

    if (!title || title.trim() === '') {
      return res.status(400).json({ error: 'Title is required and cannot be empty' });
    }

    const published = is_published ? 1 : 0;
    const publishedAt = published ? new Date().toISOString() : null;

    const result = await run(
      'INSERT INTO articles (title, content, is_published, published_at) VALUES (?, ?, ?, ?)',
      [title.trim(), content || '', published, publishedAt]
    );

    const newArticle = await get('SELECT * FROM articles WHERE id = ?', [result.lastID]);
    res.status(201).json(newArticle);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

//обновление и публикация
app.put('/api/articles/:id', async (req, res) => {
  try {
    const { title, content, is_published } = req.body;

    const existing = await get('SELECT * FROM articles WHERE id = ?', [req.params.id]);
    if (!existing) {
      return res.status(404).json({ error: 'Article not found' });
    }

    //чего нет в теле — оставляем как было
    const newTitle = title !== undefined ? title : existing.title;
    const newContent = content !== undefined ? content : existing.content;
    const newPublished = is_published !== undefined ? (is_published ? 1 : 0) : existing.is_published;

    //нельзя опубликовать без title
    if (newPublished === 1 && (!newTitle || newTitle.trim() === '')) {
      return res.status(400).json({ error: 'Cannot publish without title' });
    }

    //published_at ставим только при первой публикации
    let newPublishedAt = existing.published_at;
    if (newPublished === 1 && !existing.published_at) {
      newPublishedAt = new Date().toISOString();
    }

    await run(
      'UPDATE articles SET title = ?, content = ?, is_published = ?, published_at = ? WHERE id = ?',
      [newTitle.trim(), newContent, newPublished, newPublishedAt, req.params.id]
    );

    const updated = await get('SELECT * FROM articles WHERE id = ?', [req.params.id]);
    res.json(updated);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

//удаление статьи
app.delete('/api/articles/:id', async (req, res) => {
  try {
    const result = await run('DELETE FROM articles WHERE id = ?', [req.params.id]);

    if (result.changes === 0) {
      return res.status(404).json({ error: 'Article not found' });
    }

    res.status(204).send(); //204 удалено
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});