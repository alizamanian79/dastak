<div align="center">

<img src="public/logo.svg" width="96" alt="Dastak">

# Dastak

**جایگزین رایگان و متن‌باز Postman که در مرورگر اجرا می‌شود.**

### [▶ استفاده‌ی آنلاین](https://YOUR-DASTAK.vercel.app)

[English](./README.md) | **فارسی**

</div>

<div dir="rtl">

بدون ثبت‌نام، بدون نصب و بدون هزینه. کالکشن‌ها در مرورگر خودتان ذخیره می‌شوند.

## امکانات
- ارسال درخواست با متدهای مختلف، پارامتر، هدر و بدنه‌ی JSON، متن یا urlencoded
- احراز هویت Bearer، Basic، API Key و OAuth 2.0 (client credentials)
- ورک‌اسپیس، کالکشن، فولدر تو در تو، جست‌وجو و تاریخچه
- درگ اند دراپ و منوی راست‌کلیک
- متغیرهای محیط، سراسری و کالکشن؛ نمایش مقدار با هاور
- اسکریپت قبل از ارسال و بعد از پاسخ (بخشی از `pm`)
- ایمپورت و خروجی Postman v2.1، ایمپورت با کشیدن فایل و پشتیبان‌گیری
- ساخت مستندات PDF و مرتب‌سازی JSON
- تم روشن و تیره، رنگ دلخواه، فارسی و انگلیسی

## شروع کار
۱. یک کالکشن بسازید یا فایل‌های Postman را روی صفحه بیندازید.
۲. آدرس را وارد کنید و دکمه‌ی ارسال را بزنید.
۳. برای ذخیره‌ی توکن، در تب بعد از پاسخ بنویسید:

<div dir="ltr">

```js
pm.environment.set('token', pm.response.json().access_token);
```

</div>

## نصب

<div dir="ltr">

```bash
git clone https://github.com/USERNAME/dastak.git
cd dastak
npm install
npm run dev      # http://localhost:1379
```

### اجرای ایمیج داکر

```bash
docker run -d -p 1379:1379 alizamanian/dastak:latest
```

`http://localhost:1379`

بدون رمز اجرا می‌شود. برای تست API روی کامپیوتر یا شبکه‌ی خودتان (به جای `localhost` بنویسید `host.docker.internal`) این‌طور اجرا کنید. `127.0.0.1` را حذف نکنید تا فقط کامپیوتر خودتان دسترسی داشته باشد:

```bash
docker run -d -p 127.0.0.1:1379:1379 -e PUBLIC_MODE=false -e NO_AUTH=true alizamanian/dastak:latest
```

### Docker Compose

```bash
cp .env.example .env   # DOMAIN, APP_USER, APP_PASSWORD
docker compose up -d --build
```

[![Deploy with Vercel](https://vercel.com/button)](https://vercel.com/new/clone?repository-url=https://github.com/USERNAME/dastak&env=PUBLIC_MODE)

</div>

## امنیت
درخواست‌ها از سرور برنامه رد می‌شوند، پس اطلاعات حساس را فقط از سروری بفرستید که به آن اعتماد دارید. توکن‌ها بدون رمزنگاری در مرورگر می‌مانند. نسخه‌ی عمومی به `localhost` و شبکه‌ی داخلی دسترسی ندارد.

## مجوز
[MIT](./LICENSE)

</div>
