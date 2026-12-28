MAYAR KOZMETIK ADMIN - CLOUDFLARE PAGES KURULUMU

HEDEF ADRES:
https://mayarkozmetik.com/admin/

1) Bu paketteki admin klasörünü mağaza sitenizin proje kök dizinine ekleyin.
   Örnek:
     index.html
     assets/
     admin/
       index.html

2) Cloudflare Pages projeniz GitHub'a bağlıysa, admin klasörünü aynı GitHub deposunun köküne yükleyin ve commit/push edin.
   Cloudflare Pages otomatik deploy yapınca /admin/ adresi açılır.

3) Supabase Dashboard > Authentication > Users bölümünde yönetici e-posta/şifre hesabı oluşturun.
4) supabase-admin-setup.sql dosyasını açın. YOUR_ADMIN_EMAIL ifadesini yönetici hesabının gerçek e-postasıyla değiştirin.
5) SQL dosyasının tamamını Supabase > SQL Editor'de çalıştırın.
6) https://mayarkozmetik.com/admin/ adresine gidip yönetici hesabıyla giriş yapın.

ÖNEMLİ:
- Sadece admin klasörünü mevcut projenin köküne ekleyin; mağaza dosyalarını silmeyin veya değiştirmeyin.
- Build output directory / publish directory ayarınız ne ise admin klasörü o dizinin içinde bulunmalıdır.
- Service role anahtarını HTML'e koymayın. Panelde yalnızca publishable key bulunur.
- SQL, whatsapp_products ve perfumes tablolarında RLS'yi etkinleştirir. Mevcut herkese açık SELECT politikalarını silmez; mağaza ürünleri göstermeye devam edebilmelidir.
- Bu ilk sürüm kozmetik ürünlerinin temel alanlarını ve parfümlerin name/image_url/active alanlarını yönetir. Parfüm ml/yoğunluk/şişe fiyatları henüz bu ekranda yönetilmez.
- Fotoğraf yükleme dosyası değil, görsel URL/B2 anahtarı girme şeklindedir.
