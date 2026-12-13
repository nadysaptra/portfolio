/**
 * Contact form in a native <dialog>, sent through EmailJS's REST API (the same account, service
 * and template as the previous nadysaptra site). Openers are mailto links, so without JavaScript
 * they still work; with it they open the dialog instead.
 *
 * EmailJS public keys are designed to live in front-end code. Limit abuse in the EmailJS
 * dashboard (allowed origins, rate limits) rather than here.
 */

const EMAILJS = {
  endpoint: 'https://api.emailjs.com/api/v1.0/email/send',
  serviceId: 'service_t0787bd',
  templateId: 'template_upnx4ys',
  publicKey: 'MaJHkvJ-2foJBvy11',
};

const MESSAGES = {
  from_name: { valueMissing: 'Please tell me your name.' },
  reply_to: { valueMissing: 'I need an email to reply to.', typeMismatch: 'That email doesn’t look quite right.' },
  message: {
    valueMissing: 'Write a short message first.',
    tooShort: 'A little more detail, please (at least 10 characters).',
  },
};

function errorFor(input) {
  const v = input.validity;
  const m = MESSAGES[input.name] ?? {};
  if (v.valueMissing) return m.valueMissing;
  if (v.typeMismatch) return m.typeMismatch;
  // Browsers only report tooShort after real typing, so check the trimmed length ourselves.
  if (v.tooShort || (input.minLength > 0 && input.value.trim().length < input.minLength)) return m.tooShort;
  return '';
}

export function initContactForm() {
  const dialog = document.querySelector('.contact-dialog');
  if (!dialog || typeof dialog.showModal !== 'function') return; // keep the mailto fallback
  const form = dialog.querySelector('.contact-form');
  const fields = [...form.querySelectorAll('input[required], textarea[required]')];
  const sendError = form.querySelector('.contact-form__error');
  const submitLabel = form.querySelector('.contact-form__submit-label');
  const counter = form.querySelector('[data-count]');
  const done = dialog.querySelector('.contact-dialog__done');
  let opener = null;

  const setState = (state) => {
    dialog.dataset.state = state;
    form.hidden = state === 'sent';
    done.hidden = state !== 'sent';
    form.querySelector('.contact-form__submit').disabled = state === 'sending';
    submitLabel.textContent = state === 'sending' ? 'Sending…' : 'Send message';
  };

  const showError = (input) => {
    const message = errorFor(input);
    input.setAttribute('aria-invalid', String(Boolean(message)));
    document.getElementById(`${input.id}-error`).textContent = message;
    return !message;
  };

  const open = (event) => {
    event?.preventDefault();
    opener = event?.currentTarget ?? null;
    if (dialog.dataset.state === 'sent') {
      form.reset();
      counter.textContent = '0';
      setState('idle');
    }
    sendError.hidden = true;
    // A modal <dialog> doesn't stop the page behind it scrolling, so lock it while open.
    document.documentElement.classList.add('is-dialog-open');
    dialog.showModal();
    form.querySelector('input').focus();
  };

  const close = () => dialog.close();

  document.querySelectorAll('[data-open-contact]').forEach((el) => el.addEventListener('click', open));
  dialog.querySelectorAll('[data-close]').forEach((el) => el.addEventListener('click', close));
  dialog.addEventListener('close', () => {
    document.documentElement.classList.remove('is-dialog-open');
    opener?.focus();
  });
  // Click on the backdrop (the dialog element itself, outside its content) closes it.
  dialog.addEventListener('click', (e) => {
    if (e.target === dialog) close();
  });

  // Validate a field once the visitor leaves it, then live while they fix it.
  fields.forEach((input) => {
    input.addEventListener('blur', () => input.value && showError(input));
    input.addEventListener('input', () => {
      if (input.getAttribute('aria-invalid') === 'true') showError(input);
    });
  });
  form.message.addEventListener('input', () => {
    counter.textContent = String(form.message.value.length);
  });

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    sendError.hidden = true;
    const invalid = fields.filter((input) => !showError(input));
    if (invalid.length) {
      invalid[0].focus();
      return;
    }

    const name = form.from_name.value.trim();
    const email = form.reply_to.value.trim();
    const showSent = () => {
      dialog.querySelector('[data-done-name]').textContent = name ? `, ${name.split(' ')[0]}` : '';
      dialog.querySelector('[data-done-email]').textContent = email;
      setState('sent');
      done.querySelector('button').focus();
    };

    // Bots fill the hidden field; pretend it worked and send nothing.
    if (form.company.value) {
      showSent();
      return;
    }

    setState('sending');
    try {
      const res = await fetch(EMAILJS.endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          service_id: EMAILJS.serviceId,
          template_id: EMAILJS.templateId,
          user_id: EMAILJS.publicKey,
          template_params: { from_name: name, reply_to: email, message: form.message.value.trim() },
        }),
      });
      if (!res.ok) throw new Error(`${res.status} ${await res.text()}`);
      showSent();
    } catch (err) {
      console.error('Contact form failed:', err);
      setState('idle');
      sendError.hidden = false;
    }
  });
}
