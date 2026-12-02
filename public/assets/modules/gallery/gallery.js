const stylesheet = document.createElement("link");
stylesheet.rel = "stylesheet";
stylesheet.href = new URL("./gallery.css", import.meta.url).href;
document.head.appendChild(stylesheet);

export class Gallery {
    galleryElement;
    currentIndex = 0;
    maxIndex;
    images;

    constructor(parent, number) {
        this.maxIndex = number

        const gallery = document.createElement("div")
        gallery.className = "gallery"
        parent.appendChild(gallery)
        this.galleryElement = gallery

        this.loadImages().then(images => {
            this.images = images

            const bottom = document.createElement("img")
            bottom.className = "bottom"
            bottom.src = this.images[(this.currentIndex + 1) % this.maxIndex]
            bottom.style.display = "none"

            const top = document.createElement("img")
            top.className = "top"
            top.src = this.images[this.currentIndex]

            this.galleryElement.append(bottom, top)
        }).catch(error => {
            console.error("Failed to load gallery images.", error)
        })
    }

    start() {
        setInterval(() => {
            this.next()
        }, 10000)
    }

    loadImages() {
        const sources = Array.from({ length: this.maxIndex }, (_, index) =>
            new URL(`../../images/gallery/${index + 1}.jpg`, import.meta.url).href
        )

        return Promise.all(sources.map(source => new Promise((resolve, reject) => {
            const image = new Image()
            image.onload = () => resolve(source)
            image.onerror = () => reject(new Error(`Unable to load gallery image: ${source}`))
            image.src = source
        })))
    }

    next() {
        let bottom = this.galleryElement.querySelector(".bottom")
        let top = this.galleryElement.querySelector(".top")

        if (!bottom || !top) return

        bottom.style.display = "block"
        top.style.animation = "hide 1s"

        setTimeout(() => {
            top.src = bottom.src
            top.style.animation = ""
            this.currentIndex = (this.currentIndex + 1) % this.maxIndex
            bottom.style.display = "none"
            bottom.src = this.images[(this.currentIndex + 1) % this.maxIndex]
        }, 1000)
    }
}