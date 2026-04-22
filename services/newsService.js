const axios = require('axios');
require('dotenv').config();

const API_KEY = process.env.NEWS_API_KEY;

async function fetchNews(topic) {
  if (!API_KEY) {
    console.warn('News API key is missing.');
    return [];
  }

  try {
    // Using NewsData.io API as the key format matches pub_...
    const response = await axios.get(`https://newsdata.io/api/1/news`, {
      params: {
        apikey: API_KEY,
        q: topic,
        language: 'en'
      }
    });

    if (response.data.results) {
      return response.data.results.map(art => ({
        outlet: art.source_id || 'Unknown',
        headline: art.title,
        summary: art.description || art.content || '',
        url: art.link,
        date: art.pubDate
      }));
    }
    return [];
  } catch (error) {
    console.error('News fetch error:', error.response?.data || error.message);
    return [];
  }
}

module.exports = { fetchNews };
