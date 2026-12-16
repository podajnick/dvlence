# dvlence — aktywacja formularza kontaktowego

Formularz działa lokalnie i na GitHub Pages w trybie podglądu. Można sprawdzić pola i komunikaty PL/EN. Przeglądarka załaduje Turnstile i dopuści wysyłkę tylko pod adresem `https://dvlencemusic.com` po ustawieniu publicznego klucza widgetu. Do czasu migracji pozostaw pusty atrybut `data-turnstile-sitekey`.

## Przygotowanie Cloudflare

1. Przed publikacją uzgodnij politykę prywatności, wymagania RODO, limity wysyłki i ochronę antyspamową. Formularz nie zapisuje wiadomości w bazie ani nie loguje ich treści. Nie włączaj rejestrowania treści żądań lub nagłówków zawierających dane osobowe.
2. W [Cloudflare Email Service](https://developers.cloudflare.com/email-service/get-started/) dodaj domenę wysyłkową `dvlencemusic.com`, skonfiguruj wskazane rekordy DNS i poczekaj na weryfikację. Dodaj `dvlencemusic@gmail.com` jako adres docelowy i potwierdź go z poziomu skrzynki. [Workers Free pozwala wysyłać na zweryfikowane adresy](https://developers.cloudflare.com/email-service/configuration/send-bindings/).
3. Utwórz widget [Turnstile](https://developers.cloudflare.com/turnstile/get-started/client-side-rendering/) w trybie Managed dla hosta `dvlencemusic.com`. Publiczny sitekey jest przeznaczony dla strony. Sekret przechowuj wyłącznie w konfiguracji Workera. [Siteverify](https://developers.cloudflare.com/turnstile/get-started/server-side-validation/) musi potwierdzić token, host i akcję `contact`.

## Worker i Pages

[Pages Functions](https://developers.cloudflare.com/pages/functions/bindings/) obsługują Service Bindings. Do [Email Sending](https://developers.cloudflare.com/email-service/api/send-emails/workers-api/) potrzebny jest osobny Worker z bindingiem `send_email`. Nie trzeba przenosić do niego strony.

1. Wdróż `worker/contact.js` jako prywatny Worker modułowy, np. `dvlence-contact`. Wyłącz adres workers.dev i adresy podglądu, nie przypisuj publicznych tras. Adres `https://contact.internal/api/contact` jest wewnętrznym identyfikatorem żądania przez binding. Nie dodawaj go do DNS.
2. Ustaw w Workerze zmienną `CONTACT_FROM` na wybrany adres w zweryfikowanej domenie, np. `kontakt@dvlencemusic.com`. Dodaj sekret `TURNSTILE_SECRET` oraz binding `EMAIL` z ograniczeniem do jednego odbiorcy. Przykładowy fragment konfiguracji Wranglera dla Workera znajdziesz poniżej.

   ```toml
   workers_dev = false
   preview_urls = false

   [[send_email]]
   name = "EMAIL"
   destination_address = "dvlencemusic@gmail.com"
   ```

3. W projekcie Pages dodaj produkcyjny Service Binding `CONTACT_WORKER` wskazujący na ten Worker. Wdróż stronę wraz z `functions/api/contact.js` przez integrację Git lub Wrangler z katalogu projektu. Zachowaj katalog `functions` w katalogu głównym projektu. Do publicznych plików statycznych nie dołączaj źródeł Workera, plików konfiguracyjnych ani sekretów.
4. Sprawdź, czy `POST /api/contact` bez tokenu jest odrzucany. Dopiero po przygotowaniu usług wstaw publiczny sitekey w atrybut formularza w produkcyjnym `index.html` i ponownie wdróż stronę. Dla podglądów pozostaw go pustego. Używaj domeny bez `www` lub skieruj użytkowników na nią przed otwarciem formularza.

## Test po aktywacji

Wyślij jedną kontrolną wiadomość bez danych wrażliwych. Zweryfikuj odpowiedź HTTP 200 z `{"accepted":true}`, wyczyszczenie pól oraz komunikat sukcesu. Oznacza on przyjęcie przez usługę po zwróceniu `messageId`. Sprawdź osobno dostarczenie do Gmaila, folder spam, polskie znaki, temat i treść. Wybierz „Odpowiedz” i upewnij się, że odbiorcą odpowiedzi jest adres wpisany w formularzu.

Po błędzie lub przekroczeniu 15 sekund formularz zachowuje wpisane dane. Przed ponowieniem testu sprawdź skrzynkę, bo przerwanie oczekiwania w przeglądarce nie anuluje rozpoczętej wysyłki. Aby wyłączyć wysyłkę, usuń binding `CONTACT_WORKER` z Pages i wdróż ponownie stronę z pustym sitekey.
