(function () {
    gsap.registerPlugin(MorphSVGPlugin);

    var menuItemsShape = document.querySelector(".js-shape");
    var linksWrapper = document.querySelector(".js-menu-items-wrapper");
    var linksItems = document.querySelectorAll(".js-menu-item");
    var activeItem = document.querySelector(".js-menu-item.is-active");
    var shapePathEl = document.querySelector(".js-items-shape-path");

    if (!menuItemsShape || !linksWrapper || !activeItem || !shapePathEl) {
        return;
    }

    var mobileQuery = window.matchMedia("(max-width: 800px)");
    var reducedMotionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");

    function animateShape(item, immediate) {
        var isImmediate = Boolean(immediate) || reducedMotionQuery.matches;
        var posProps = {
            x: mobileQuery.matches ? 0 : item.offsetLeft,
            y: item.offsetTop
        };
        var morphTarget = item.dataset.morph;

        if (isImmediate) {
            gsap.killTweensOf([menuItemsShape, shapePathEl]);
            gsap.set(menuItemsShape, posProps);
            gsap.set(shapePathEl, { morphSVG: morphTarget });
            return;
        }

        gsap.to(menuItemsShape, {
            duration: 0.6,
            x: posProps.x,
            y: posProps.y,
            ease: "power2.out",
            overwrite: "auto"
        });

        gsap.to(shapePathEl, {
            duration: 1,
            morphSVG: morphTarget,
            overwrite: "auto"
        });
    }

    animateShape(activeItem, true);

    linksItems.forEach(function (item) {
        item.addEventListener("mouseenter", function () {
            animateShape(item);
        });

        item.addEventListener("focusin", function () {
            animateShape(item);
        });

        item.addEventListener("click", function () {
            activeItem.classList.remove("is-active");
            item.classList.add("is-active");
            activeItem = item;
            animateShape(activeItem);
        });
    });

    linksWrapper.addEventListener("mouseleave", function () {
        animateShape(activeItem);
    });

    linksWrapper.addEventListener("focusout", function (event) {
        if (!linksWrapper.contains(event.relatedTarget)) {
            animateShape(activeItem);
        }
    });

    window.addEventListener("resize", function () {
        animateShape(activeItem, true);
    });
})();
