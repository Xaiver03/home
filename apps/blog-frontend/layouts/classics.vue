<!-- 经典布局，头部，内容区，底部 -->
<script setup>

</script>

<template>
    <div id="classics-layout" >
        <CommonNaviHeader></CommonNaviHeader>
        <RepeatFlexedTool />
        <div id="content">
            <slot></slot>
        </div>
        <a class="reading-top" href="#classics-layout">返回顶部 ↑</a>
        <CommonBottomContent></CommonBottomContent>
    </div>
</template>

<style lang="scss" scoped>
#classics-layout {
    background-color: $main-background-color;
    color: $main-text-color;

    #content {
        min-height: calc(100dvh - 11rem);
    }

    .reading-top {
        display: none;
    }

    @media (max-width: 1280px) {
        .reading-top {
            display: block;
            width: fit-content;
            margin: 0 auto;
            padding: 1.2rem;
            color: $secondary-text-color;
        }
    }

    @media (max-width: 640px) {
        padding-bottom: calc(7.6rem + env(safe-area-inset-bottom));

        :deep(#bottom > div) {
            width: 92%;
        }
    }

}
</style>
