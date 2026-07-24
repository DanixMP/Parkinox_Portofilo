export default Array.from({ length: 25 }, (_, index) =>
{
    const number = index + 1
    const id = `photo-${String(number).padStart(2, '0')}`

    return {
        title: `Photo ${number}`,
        image: id,
        imageMini: `${id}-mini`,
    }
})
