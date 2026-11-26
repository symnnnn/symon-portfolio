const loader = document.querySelector('#loader');
document.documentElement.style.overflow = 'hidden';

function hideLoader() {
	loader.style.opacity = '0';
	setTimeout(() => {
		loader.remove();
		document.documentElement.style.overflow = '';
	}, 500);
}

const pageLoaded = document.readyState === 'complete'
	? Promise.resolve()
	: new Promise((resolve) => addEventListener('load', resolve, { once: true }));
const minimumTime = new Promise((resolve) => setTimeout(resolve, 700));
const failsafe = new Promise((resolve) => setTimeout(resolve, 4000));

Promise.race([Promise.all([pageLoaded, document.fonts.ready, minimumTime]), failsafe]).then(hideLoader);

const header = document.querySelector('header');
const nav = header.querySelector('nav');
let lastY = scrollY, ticking = false;

addEventListener('scroll', () => {
	if (ticking) return;
	ticking = true;
	requestAnimationFrame(() => {
		const y = scrollY;
		nav.dataset.scrolled = y > 24;
		const dy = y - lastY;
		if (y <= 160) { header.dataset.hidden = false; lastY = y; }
		else if (Math.abs(dy) > 8) { header.dataset.hidden = dy > 0 && !header.matches(':focus-within'); lastY = y; }
		ticking = false;
	});
}, { passive: true });

fetch('./templates/modal.html')
	.then((r) => {
		if (!r.ok) throw new Error(`modal.html: ${r.status}`);
		return r.text();
	})
	.then((html) => {
		document.body.insertAdjacentHTML('beforeend', html);
		initGallery();
	})
	.catch(console.error);

function initGallery() {

	const galleries = {
		kissy: {
			title: 'Kissy Cafe Inventory System',
			images: [
				{ src: './images/Kissycafe1.jpeg', alt: 'Login screen of the Kissy Cafe inventory system' },
			],
		},
		cl: {
			title: 'ColdLauncher',
			images: [
				{ src: './images/coldlauncher1.png', alt: 'ColdLauncher, a custom launcher for Minecraft' },
				{ src: './images/coldlauncher2.png', alt: 'ColdLauncher, a custom launcher for Minecraft' },
				{ src: './images/coldlauncher3.png', alt: 'ColdLauncher, a custom launcher for Minecraft' },
			],
		},
	};

	const dialog = document.querySelector('#gallery');
	const img = dialog.querySelector('[data-img]');
	const dots = dialog.querySelector('[data-dots]');
	const prev = dialog.querySelector('[data-prev]');
	const next = dialog.querySelector('[data-next]');
	let images = [], index = 0;

	function show() {
		const { src, alt = '' } = images[index];
		img.src = src;
		img.alt = alt;

		const multiple = images.length > 1;
		prev.hidden = next.hidden = dots.hidden = !multiple;
		dots.innerHTML = multiple
			? images.map((_, i) => `
				<button type="button" data-dot="${i}" aria-label="Go to image ${i + 1}" class="group p-1">
					<span class="block size-2.5 rounded-full transition ${i === index ? 'bg-[#52A535]' : 'bg-[#4A4B4C] group-hover:bg-[#6FCB4B]'}"></span>
				</button>`).join('')
			: '';
	}

	async function go(i) {
		index = (i + images.length) % images.length;
		show();
		await img.decode().catch(() => {});
	}

	function closeGallery() {
		if (!dialog.open || dialog.classList.contains('closing')) return;
		if (matchMedia('(prefers-reduced-motion: reduce)').matches) return dialog.close();
		dialog.classList.add('closing');
		dialog.addEventListener('animationend', () => {
			dialog.classList.remove('closing');
			dialog.close();
		}, { once: true });
	}

	document.querySelectorAll('[data-gallery]').forEach((btn) => {
		btn.addEventListener('click', async () => {
			const g = galleries[btn.dataset.gallery];
			images = g.images;
			index = 0;
			dialog.setAttribute('aria-label', g.title);
			show();
			await img.decode().catch(() => {});
			document.documentElement.style.overflow = 'hidden';
			dialog.showModal();
		});
	});

	prev.addEventListener('click', () => go(index - 1));
	next.addEventListener('click', () => go(index + 1));
	dots.addEventListener('click', (e) => {
		const dot = e.target.closest('[data-dot]');
		if (dot) go(Number(dot.dataset.dot));
	});
	dialog.querySelector('[data-close]').addEventListener('click', closeGallery);
	dialog.addEventListener('click', (e) => { if (e.target === dialog) closeGallery(); });
	dialog.addEventListener('cancel', (e) => { e.preventDefault(); closeGallery(); });
	dialog.addEventListener('close', () => { document.documentElement.style.overflow = ''; });
	dialog.addEventListener('keydown', (e) => {
		if (images.length < 2) return;
		if (e.key === 'ArrowLeft') go(index - 1);
		if (e.key === 'ArrowRight') go(index + 1);
	});
}