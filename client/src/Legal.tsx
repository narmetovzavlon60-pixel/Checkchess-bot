import { useState } from 'react';
import { lang } from './i18n';

export const VERSION = '2026-12-23';
const CONTACT = 'narmetovzavlon60@gmail.com';

const DOCS = {
  ru: {
    accept: 'Мне есть 18 лет или есть разрешение родителей. Принимаю условия',
    parts: [
      ['Условия использования', 'Checkchess создан только для развлечения и обучения настольным и карточным играм. Используя приложение, вы принимаете эти условия.'],
      ['Без игры на деньги', 'В приложении нет ставок на деньги, платежей, призов и вывода средств. Монеты, фишки и рейтинг не имеют денежной стоимости, их нельзя купить, продать или обменять.'],
      ['Запрещено', 'Играть на деньги или имущество с помощью приложения, брать плату за участие, продавать монеты или аккаунты, жульничать, взламывать и выдавать сервис за свой. Коммерческое использование возможно только по письменному согласию автора.'],
      ['Ответственность', 'Пользователь сам отвечает за свои действия и соблюдение законов. Автор не участвует в договорённостях между игроками и не отвечает за них в пределах, разрешённых законом. Сервис предоставляется «как есть»: возможны перерывы, ошибки и потеря прогресса. Нарушителей можно ограничить в доступе.'],
      ['Конфиденциальность', 'Мы получаем из Telegram ваш ID и имя, храним монеты, темы, результаты, рейтинг, даты посещений и кто вас пригласил. Имя и рейтинг видны другим игрокам. Аватар только показывается на вашем устройстве. Пароли, контакты и переписку приложение не получает.'],
      ['Где хранятся данные', 'Используются сервисы Supabase (Ирландия), Render (Германия), Cloudflare и Telegram. Принимая условия, вы соглашаетесь на обработку и передачу этих данных за пределы Узбекистана.'],
      ['Ваши права', `Вы можете запросить свои данные или их удаление: ${CONTACT}. Условия могут меняться, о существенных изменениях мы попросим согласие заново.`],
    ],
  },
  uz: {
    accept: 'Men 18 yoshdaman yoki ota-onam ruxsati bor. Shartlarni qabul qilaman',
    parts: [
      ['Foydalanish shartlari', 'Checkchess faqat koʻngilochar va stol hamda karta oʻyinlarini oʻrganish uchun yaratilgan. Ilovadan foydalanib, siz ushbu shartlarni qabul qilasiz.'],
      ['Pulga oʻyin yoʻq', 'Ilovada pul tikish, toʻlovlar, sovrinlar va mablagʻ yechish yoʻq. Tanga, fishka va reytingning pul qiymati yoʻq, ularni sotib olish, sotish yoki almashtirish mumkin emas.'],
      ['Taqiqlanadi', 'Ilova yordamida pul yoki mol-mulkka oʻynash, ishtirok uchun haq olish, tanga yoki akkaunt sotish, firibgarlik qilish, buzib kirish va xizmatni oʻzinikidek koʻrsatish. Tijoriy foydalanish faqat muallifning yozma roziligi bilan mumkin.'],
      ['Javobgarlik', 'Foydalanuvchi oʻz harakatlari va qonunlarga rioya qilish uchun oʻzi javob beradi. Muallif oʻyinchilar orasidagi kelishuvlarda ishtirok etmaydi va qonun ruxsat bergan doirada ular uchun javobgar emas. Xizmat «boricha» taqdim etiladi: uzilishlar, xatolar va natijalar yoʻqolishi mumkin. Qoidabuzarlarning kirishi cheklanishi mumkin.'],
      ['Maxfiylik', 'Telegramdan ID va ismingizni olamiz, tangalar, mavzular, natijalar, reyting, tashrif sanalari va sizni kim taklif qilganini saqlaymiz. Ism va reyting boshqa oʻyinchilarga koʻrinadi. Avatar faqat qurilmangizda koʻrsatiladi. Ilova parol, kontakt va yozishmalarni olmaydi.'],
      ['Maʼlumotlar qayerda saqlanadi', 'Supabase (Irlandiya), Render (Germaniya), Cloudflare va Telegram xizmatlari ishlatiladi. Shartlarni qabul qilib, siz bu maʼlumotlar qayta ishlanishi va Oʻzbekiston tashqarisiga uzatilishiga rozilik berasiz.'],
      ['Huquqlaringiz', `Maʼlumotlaringizni soʻrashingiz yoki oʻchirishni talab qilishingiz mumkin: ${CONTACT}. Shartlar oʻzgarishi mumkin, muhim oʻzgarishlarda roziligingizni qayta soʻraymiz.`],
    ],
  },
};

export default function Legal({ onClose, onAccept }: { onClose?: () => void; onAccept?: () => void }) {
  const [shown, setShown] = useState(lang);
  const [full, setFull] = useState(!onAccept);
  const doc = DOCS[shown];
  return (
    <main className="notranslate">
      <div className="actions">
        <button onClick={() => setShown('ru')}>Русский</button>
        <button onClick={() => setShown('uz')}>Oʻzbekcha</button>
      </div>
      {!full && <><h1>Checkchess</h1><p className="panel">{shown === 'ru' ? 'Игры для развлечения и обучения, без игры на деньги. Мы храним ваше имя, Telegram ID и результаты, в том числе за пределами Узбекистана.' : 'Koʻngilochar va oʻrgatuvchi oʻyinlar, pulga oʻyin yoʻq. Ismingiz, Telegram ID va natijalaringizni saqlaymiz, shu jumladan Oʻzbekistondan tashqarida.'}</p>
        <button className="legal-link" onClick={() => setFull(true)}>{shown === 'ru' ? 'Читать полностью' : 'Toʻliq oʻqish'}</button></>}
      {full && doc.parts.map(([title, text]) => <section key={title}><h2>{title}</h2><p>{text}</p></section>)}
      <div className="actions">
        {onAccept && <button className="gold" onClick={onAccept}>{doc.accept}</button>}
        {onClose && <button onClick={onClose}>✕</button>}
      </div>
    </main>
  );
}
