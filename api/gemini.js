// Vercel Sunucu Aracı Fonksiyonu (api/gemini.js)
// GitHub reponuzda dosya adını 'api/gemini.js' yazarak bu kodun tamamını yapıştırabilirsiniz.
module.exports = async (req, res) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  // Tarayıcı ön kontrol (CORS preflight) isteğini onayla
  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  // Yalnızca POST isteklerini kabul et
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Sadece POST isteği desteklenir.' });
  }

  // Vercel Environment Variables içinden gizli API anahtarını oku
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return res.status(500).json({ error: 'Sunucuda GEMINI_API_KEY ortam değişkeni tanımlı değil.' });
  }

  try {
    const body = typeof req.body === 'string' ? JSON.parse(req.body) : (req.body || {});
    const { model, payload } = body;

    // İzin verilen Gemini metin ve sesli okuma (TTS) modelleri
    const allowedModels = [
      'gemini-3-flash-preview',
      'gemini-2.5-flash',
      'gemini-3.5-flash-lite',
      'gemini-2.5-flash-preview-tts',
      'gemini-3.8-flash-lite-tts'
    ];

    if (!model || !allowedModels.includes(model) || !payload) {
      return res.status(400).json({ error: 'Geçersiz model veya istek verisi.' });
    }

    // Seçilen Gemini modeline istek gönderen yardımcı fonksiyon
    const callModel = async (targetModel) => {
      const url = `https://generativelanguage.googleapis.com/v1beta/models/${targetModel}:generateContent?key=${apiKey}`;
      const upstream = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      const data = await upstream.json();
      return { status: upstream.status, data };
    };

    let result = await callModel(model);

    // Eğer metin modeli 404 verirse kararlı modele otomatik yedek geçiş yap
    if (result.status === 404 && !model.includes('tts')) {
      result = await callModel('gemini-2.5-flash');
    }

    return res.status(result.status).json(result.data);
  } catch (err) {
    return res.status(500).json({ error: 'Yapay zekâ sunucusuna bağlanılamadı.' });
  }
};
