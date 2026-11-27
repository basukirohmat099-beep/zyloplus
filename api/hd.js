// Proxy server-side ke API Nexadev (menghindari error CORS di browser)
module.exports = async (req, res) => {
  const image = req.query && req.query.image;
  if (!image || !/^https?:\/\//i.test(image)) {
    return res.status(400).json({ status: false, error: 'Parameter image tidak valid' });
  }
  try {
    const r = await fetch('https://api.nexadev.my.id/tools/hd/?image=' + encodeURIComponent(image));
    const text = await r.text();
    let data;
    try { data = JSON.parse(text); }
    catch { return res.status(502).json({ status: false, error: 'Balasan API bukan JSON' }); }
    res.setHeader('Cache-Control', 'no-store');
    return res.status(r.ok ? 200 : r.status).json(data);
  } catch (e) {
    return res.status(502).json({ status: false, error: 'Gagal menghubungi API Nexadev' });
  }
};
