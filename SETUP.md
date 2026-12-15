# Instagram AI Agent — एक बार का सेटअप (लगभग 30–40 मिनट)

सेटअप के बाद एजेंट रोज़ 5 पोस्ट अपने-आप डालेगा। इसके लिए आपका कंप्यूटर चालू रखना ज़रूरी नहीं है।

| समय (IST) | पोस्ट का टाइप |
|---|---|
| 09:00 | AI News (वेब से ताज़ा खबर खोजकर) |
| 12:30 | Concept (RAG, Agents, Embeddings...) |
| 15:30 | Interview Question |
| 18:30 | Workflow |
| 21:00 | AI Tool / Tip |

हर पोस्ट के लिए एजेंट ये करता है: टॉपिक चुनना → (News हो तो) रिसर्च → Claude से कैरोसेल लिखवाना → आपके ब्रांड वाली 7–9 स्लाइड्स बनाना → कैप्शन और हैशटैग जोड़ना → Instagram पर पोस्ट करना। पुराने टॉपिक्स `data/history.json` में सेव रहते हैं, ताकि कोई टॉपिक दोबारा न आए।

---

## Step 1 — Instagram को Professional अकाउंट बनाएँ (2 मिनट)
Instagram app → Settings → **Account type and tools** → **Switch to professional account** → **Creator** चुनें।

## Step 2 — Meta Developer App और Token (15 मिनट)
1. https://developers.facebook.com पर अपने Facebook अकाउंट से लॉगिन करें और **My Apps → Create App** पर जाएँ।
2. Use case में **"Manage messaging & content on Instagram"** चुनें।
3. **Instagram API with Instagram login → API setup** खोलें, फिर **Add account** से अपना Instagram अकाउंट जोड़ें।
4. Permissions `instagram_business_basic` और `instagram_business_content_publish` ऑन करें।
5. **Generate token** दबाएँ। यहाँ से दो चीज़ें कॉपी करें:
   - **Access token** (बहुत लंबा टेक्स्ट होता है) → यही `IG_ACCESS_TOKEN` है
   - **Instagram User ID** (सिर्फ़ नंबर) → यही `IG_USER_ID` है

अपने खुद के अकाउंट पर पोस्ट करने के लिए App Review की ज़रूरत नहीं पड़ती।

## Step 3 — Claude API key (5 मिनट)
https://console.anthropic.com → **API Keys → Create Key** पर जाकर key बनाएँ, और **Billing** में $15–20 का क्रेडिट डालें।
अनुमानित खर्च: रोज़ 5 पोस्ट पर लगभग $15–25 (₹1,300–2,100) महीना।

## Step 4 — GitHub पर डालें (10 मिनट)
1. https://github.com पर अकाउंट बनाएँ और **New repository** से `insta-agent` नाम की **Public** repo बनाएँ।
   Instagram स्लाइड्स की इमेज यहीं से डाउनलोड करता है, इसलिए repo Public होनी चाहिए। आपकी keys इसमें नहीं जातीं, वो Secrets में अलग रहती हैं।
2. यह पूरा `insta-agent` फ़ोल्डर उस repo में अपलोड करें। `node_modules` फ़ोल्डर अपलोड न करें। (यह step मैं भी कर सकता हूँ।)
3. Repo में **Settings → Secrets and variables → Actions → New repository secret** पर जाकर ये 4 secrets जोड़ें:
   - `ANTHROPIC_API_KEY`
   - `IG_ACCESS_TOKEN`
   - `IG_USER_ID`
   - `GH_PAT`: GitHub → Settings → Developer settings → Fine-grained token बनाएँ। उसे सिर्फ़ इसी repo का access दें, और **Secrets: Read and write** permission दें। इसकी मदद से एजेंट हर 15 दिन में Instagram token खुद रिन्यू करता है, वरना token 60 दिन में एक्सपायर हो जाता है।
4. उसी पेज पर **Variables** टैब में `IG_HANDLE` = आपका Instagram handle (जैसे `@rahulyadavai`) डालें।

## Step 5 — पहला टेस्ट
Repo → **Actions → Instagram post → Run workflow** दबाएँ। 3–5 मिनट में पोस्ट Instagram पर आ जानी चाहिए।
इसके बाद एजेंट रोज़ अपने-आप चलेगा।

---

## बाद में कुछ बदलना हो तो
- **रंग, नाम, पोस्ट की भाषा, कैटेगरी:** `src/config.ts`
- **पोस्ट का समय या दिन में कितनी पोस्ट:** `.github/workflows/post.yml` में cron लाइनें
- **बिना पोस्ट किए सिर्फ़ प्रीव्यू (लोकल):** `.env` बनाकर `npm run preview -- --slot 2` चलाएँ
- **कोई पोस्ट फ़ेल हुई?** GitHub → Actions में लाल ❌ वाले run पर क्लिक करके एरर देख सकते हैं।
