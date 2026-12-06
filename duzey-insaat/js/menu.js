function movepic(imgName, imgSrc) {
	var img = document.images[imgName];
	if (img) {
		img.src = imgSrc;
	}
}
