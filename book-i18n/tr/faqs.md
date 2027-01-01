<h1 id="faqs" class="faq-title">SSS</h1>

## Yani USD8 ve sUSD8 bana ücretsiz koruma mı sağlıyor? {#so-i-get-free-insurance-from-usd8--susd8}

Evet, USD8'i diğer stablecoin'lerden ayıran avantaj tam da bu. Her blokta Koruma Puanı kazanırsınız; ne kadar çok USD8/sUSD8'i ne kadar uzun süre tutarsanız o kadar çok puan kazanırsınız.

Puan birikim hızı varlığa göre değişir: Şu anda 1 USD8 size günde 1 puan, 1 sUSD8 ise günde 0.1 puan kazandırır.


## Ödeme nereden geliyor? {#where-does-the-insurance-payout-come-from}

Ödemeler, herkesin yatırım yapabildiği açık token kasaları olan [Teminat Havuzlarından](./cover-pools.md) karşılanır. Şu anda iki havuz var: [biri wstETH, diğeri USD8 tutuyor](https://usd8.fi/#cover-pools).

Yatırımcılar, USD8 hazinesinin getirisiyle finanse edilen yüksek bir yıllık getiriyle ödüllendirilir. Ancak korunan bir token dayanak varlığına göre %20'den fazla düşerse yatırdıkları varlıklar talepleri ödemek için kullanılabilir; her olayda her Teminat Havuzunun bakiyesinin %50'sine kadarı kullanılabilir. Yüksek risk, yüksek getiri.


## Koruma puanımı talep için ne zaman kullanabilirim? {#when-can-i-use-my-insurance-score-for-a-claim}

Koruma puanı, kazanıldıktan 7 gün sonra kullanılabilir hâle gelir ve taleplerde yalnızca kullanılabilir puan harcanabilir.
  
## Eskiden USD8'im vardı ama artık yok, yine de korunuyor muyum? {#i-had-usd8-before-but-not-now-am-i-still-insured}

Evet. Bir miktar koruma puanı biriktirmiş olmalısınız ve bu puanın süresi dolmaz. Puanınız en az 7 günlük olduğu sürece talepte bulunabilirsiniz.

## Ne kadar ödeme alırım? {#how-much-payout-do-i-get}

Bu iki şeye bağlıdır: 1. Koruma puanınızın, aynı anda talepte bulunan diğer kişilerinkine oranı, 2. teminat havuzu büyüklük limiti.

Koruma Puanınız ne kadar yüksekse talebinizin ağırlığı da o kadar artar. Azami ödeme %80'dir; puanınız düşükse daha azını alabilirsiniz. Ancak nihai ödemeyi çok düşük bulursanız her zaman kabul etmemeyi seçebilir ve Koruma Puanınızı ileride kullanmak üzere saklayabilirsiniz.



## Talepte bulunurken neler gerekir? {#whats-needed-when-filing-a-claim}

- Talepte bulunduğunuz korunan token
- Koruma puanı
- Talep hakkınız varsa talepten sonra iade edilen 10 USD8 depozito
- Booster'lar (isteğe bağlı)




## Teminat Havuzu LP'lerinin riskini nasıl azaltıyorsunuz? {#how-do-you-reduce-the-cover-pool-lp-risk}

Teminat Havuzu varlıkları talepleri karşılamak için kullanılabilir; bu da havuzları daha riskli kılar ve bu yüzden daha yüksek yıllık getiri sunarlar. Teminat Havuzu riskini azaltmak için ekibimiz:
- koruma sunmadan önce her protokolü bağımsız olarak inceler
- her protokolün üçüncü taraf denetimlerini gözden geçirir
- sürekli izlemeye dayanarak her protokolün teminatını ayarlar veya kaldırır

Taleplerin sık yaşanması beklenmez, ancak bu olasılık her zaman vardır.



## Betada neler farklı? {#whats-different-in-beta}
Betada, sonrasında kaldırmayı planladığımız birkaç güvenlik önlemi bulunur; beta süresince yönetici/Timelock özel hak ve yetkilere sahiptir.
- Düşük bir ihtimal olsa da TEE arızalanırsa yönetici uzlaştırmaları imzalayabilir. Yönetici veya Timelock, yeni bir uzlaştırma kökü (settlement root) göndererek bir olayın ödeme uzlaştırmasına itiraz edebilir. Bu, talep sürecine 3 günlük bir itiraz süresi de ekler; bu süre beta sonrasında kaldırılacak.
- Timelock; Registry, USD8, Treasury ve DefiInsurance sözleşmelerini yükseltebilir. Beta sonrasında yükseltilebilirliği kaldırmayı planlıyoruz.


## USD8'in bir yönetişim token'ı var mı? {#does-usd8-has-a-governance-token}
Şu an için yok.

## USD8'in içerdiği tüm riskleri görebilir miyim? {#show-all-the-risk-involved-in-usd8}
Elbette, [Şeffaflık](./transparency.md) sayfasına bakın.

## USD8 nasıl para kazanıyor? {#how-does-usd8-make-money}
USD8'in birkaç gelir modeli var:
- USD8 hazine getirisinin bir kısmı
- Ödemeden artan %20: Talep sahipleri en fazla %80 teminat aldığından kalan %20, USD8'in ücretidir
- [Beyaz Şapka Ekonomisi](white-hat-economy.md) aracılığıyla geri kazanılan kayıpların bir kısmı


## USD8'e nasıl katkıda bulunabilirim? {#how-can-i-contribute-to-usd8}

Mekanizma tasarımı, ortaklıklar, pazarlama ve daha birçok alanda topluluk katkılarını memnuniyetle karşılıyoruz. Önerilerinizi, eleştirilerinizi veya fikirlerinizi paylaşmak için [usd8-core deposunda bir issue açın](https://github.com/Usd8-fi/usd8-core/issues) ya da ekiple tartışmak için [Telegram grubumuza](https://t.me/+e84i2oYk1ao1MTk1) katılın. Katkıda bulunanlar [Booster](defi-insurance.md#boosters) kazanabilir.

  
  

## USD8'in arkasında kim var? {#who-is-behind-usd8}

USD8, önde gelen DeFi protokollerini ve L2'leri denetleme konusunda 7 yılı aşkın deneyime sahip bir güvenlik araştırmacısı olan [@codephobic](https://x.com/codephobic) tarafından geliştiriliyor.
