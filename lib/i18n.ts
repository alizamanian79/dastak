import { useStore } from './store';
const fa: Record<string, string> = {
  'Send': 'ارسال', 'Sending…': 'در حال ارسال…', 'New': 'جدید', 'Import': 'ورود', 'Export to Postman': 'خروجی Postman', 'Backup': 'پشتیبان',
  'collections': 'کالکشن‌ها', 'environments': 'محیط‌ها', 'history': 'تاریخچه', 'Drop here to move out of collections': 'برای خارج کردن از کالکشن، اینجا رها کن', 'post-response': 'بعد از پاسخ (post-response)', 'Drop files to import': 'فایل‌ها را برای ایمپورت رها کنید', 'Add request': 'ریکوست جدید', 'Add folder': 'فولدر جدید', 'Open': 'باز کردن', 'Copy URL': 'کپی آدرس', 'Duplicate': 'ساخت کپی', 'Deactivate': 'غیرفعال‌کردن', 'Search requests': 'جست‌وجوی درخواست', 'Request': 'درخواست', 'Collection': 'کالکشن', 'Environment': 'محیط',
  'Workspace': 'ورک‌اسپیس', 'Folder': 'فولدر', 'New workspace': 'ورک‌اسپیس جدید', 'New folder': 'فولدر جدید', 'New collection': 'کالکشن جدید', 'New environment': 'محیط جدید', 'Rename': 'تغییر نام', 'Delete': 'حذف', 'Cancel': 'انصراف', 'Save': 'ذخیره', 'Name': 'نام',
  'No requests yet. Create one or import a collection.': 'هنوز درخواستی نیست. بسازید یا کالکشن وارد کنید.', 'Sent requests appear here.': 'درخواست‌های ارسال‌شده اینجا می‌آیند.',
  'Pick a request from the sidebar, create one, or import your Postman files.': 'یک درخواست انتخاب کنید، بسازید یا فایل Postman وارد کنید.',
  'No environment': 'بدون محیط', 'params': 'پارامترها', 'auth': 'احراز هویت', 'headers': 'هدرها', 'body': 'بدنه', 'pre-request': 'پیش‌درخواست', 'tests': 'تست‌ها',
  'Get access token': 'دریافت توکن', 'Beautify and fix JSON': 'مرتب‌سازی و اصلاح JSON', 'Waiting for the response…': 'در انتظار پاسخ…', 'Press Send to see the response.': 'برای دیدن پاسخ ارسال را بزنید.', 'Request failed:': 'درخواست ناموفق:', 'Response headers': 'هدرهای پاسخ',
  'Variable': 'متغیر', 'Type': 'نوع', 'Initial value': 'مقدار اولیه', 'Current value': 'مقدار فعلی', 'Secrets': 'مقادیر مخفی', 'Persist all': 'ثبت همه', 'Reset all': 'بازنشانی همه', 'Set active': 'فعال کن', 'Active': 'فعال', 'Globals': 'سراسری', 'Edit': 'ویرایش',
  'Description': 'توضیحات', 'Title': 'عنوان', 'Documentation': 'مستندات', 'Back': 'قبلی', 'Next': 'بعدی', 'Close': 'بستن', 'Create PDF': 'ساخت PDF', 'Document name': 'نام مستند', 'Document title': 'عنوان در مستند', 'In the print window, choose Save as PDF.': 'در پنجره‌ی چاپ، گزینه‌ی Save as PDF را انتخاب کنید.', 'Colors': 'رنگ‌ها', 'Reset': 'پیش‌فرض',
  'URL path': 'مسیر URL', 'JSON key': 'کلید JSON', 'Text value': 'مقدار متنی', 'Number': 'عدد', 'Keyword': 'کلمه کلیدی', 'Collections': 'کالکشن‌ها',
};
export function useT() {
  const lang = useStore(s => s.lang);
  return (k: string) => (lang === 'fa' ? fa[k] ?? k : k);
}
