// image: URL of the saved image, imageUrl: preview of a newly selected file
const ImageContainer = ( {imageUrl, image, placeholder = "/shoe-colorful-placeholder.png"} ) => {  
  return (
    <>
      {!imageUrl && image && (
        <img
          src={image}
          alt=""
          className="rounded-lg object-scale-down max-h-36"
        />
      )}
      {imageUrl && (
        <img
          src={imageUrl}
          alt={"New Equipment Image"}
          className="rounded-lg object-scale-down max-h-36"
        />
      )}
      {!image && !imageUrl && (
        <img
          src={placeholder}
          alt="Equipment placeholder picture"
          className="rounded-lg object-scale-down max-h-36"
        />
      )}
    </>
  );
};

export default ImageContainer;
